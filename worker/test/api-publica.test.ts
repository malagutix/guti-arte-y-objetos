import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import type { Obra, ObraResumen, PedidoCreado } from "@shared/tipos";
import { cargarObras, json, pedir } from "./helpers";

beforeEach(cargarObras);

describe("GET /api/obras", () => {
  it("incluye cabeceras de seguridad", async () => {
    const res = await pedir("/api/obras");
    expect(res.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("lista las obras visibles, sin las ocultas, con su primera imagen", async () => {
    const res = await pedir("/api/obras");
    expect(res.status).toBe(200);
    const obras = (await res.json()) as ObraResumen[];
    expect(obras.map((o) => o.slug)).toEqual(["lampara", "pez", "ciudad", "reloj"]);
    expect(obras[0].imagen?.url).toBe("/media/seed/a.webp");
    expect(obras[1].imagen).toBeNull();
    expect(obras[3].imagen?.url).toBe("/media/seed/reloj-portada.webp");
    expect(obras[3].imagen?.tipo).toBe("imagen");
  });

  it("filtra por estado, destacada y categoría", async () => {
    const vendidas = (await (await pedir("/api/obras?estado=vendida")).json()) as ObraResumen[];
    expect(vendidas.map((o) => o.slug)).toEqual(["ciudad"]);

    const destacadas = (await (await pedir("/api/obras?destacada=1")).json()) as ObraResumen[];
    expect(destacadas.map((o) => o.slug)).toEqual(["lampara", "reloj"]);

    const utilitarias = (await (
      await pedir("/api/obras?categoria=utilitario-y-decoracion")
    ).json()) as ObraResumen[];
    expect(utilitarias.map((o) => o.slug)).toEqual(["lampara", "reloj"]);
    expect(utilitarias[0].categoria).toBe("utilitario-y-decoracion");
  });

  it("rechaza filtros inválidos", async () => {
    expect((await pedir("/api/obras?estado=oculta")).status).toBe(400);
    expect((await pedir("/api/obras?categoria=Cuadros")).status).toBe(400);
  });
});

describe("GET /api/obras/:slug", () => {
  it("devuelve el detalle con todos los medios en orden", async () => {
    const res = await pedir("/api/obras/lampara");
    expect(res.status).toBe(200);
    const obra = (await res.json()) as Obra;
    expect(obra.medios.map((m) => m.url)).toEqual([
      "/media/seed/a.webp",
      "/media/seed/b.webp",
      "/media/seed/v.mp4",
    ]);

    const reloj = (await (await pedir("/api/obras/reloj")).json()) as Obra;
    expect(reloj.imagen?.url).toBe("/media/seed/reloj-portada.webp");
    expect(reloj.imagen?.tipo).toBe("imagen");
  });

  it("no muestra las obras ocultas", async () => {
    expect((await pedir("/api/obras/secreta")).status).toBe(404);
    expect((await pedir("/api/obras/no-existe")).status).toBe(404);
  });
});

describe("GET /media/*", () => {
  it("sirve archivos de R2 con cache largo y soporta Range", async () => {
    await env.MEDIA.put("obras/1/prueba.txt", "0123456789", {
      httpMetadata: { contentType: "text/plain" },
    });
    const res = await pedir("/media/obras/1/prueba.txt");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/plain");
    expect(res.headers.get("Cache-Control")).toContain("immutable");
    expect(await res.text()).toBe("0123456789");

    const parcial = await pedir("/media/obras/1/prueba.txt", { headers: { Range: "bytes=2-4" } });
    expect(parcial.status).toBe(206);
    expect(parcial.headers.get("Content-Range")).toBe("bytes 2-4/10");
    expect(await parcial.text()).toBe("234");

    expect((await pedir("/media/no/existe.webp")).status).toBe(404);
  });
});

describe("POST /api/pedidos", () => {
  const datos = { nombre: "Ana", telefono: "223 555 1234", obraIds: [1, 4] };

  it("guarda el pedido con sus items y devuelve la URL de WhatsApp", async () => {
    const res = await pedir("/api/pedidos", json("POST", datos));
    expect(res.status).toBe(201);
    const { id, whatsappUrl } = (await res.json()) as PedidoCreado;
    expect(whatsappUrl).toMatch(/^https:\/\/wa\.me\/5492236031432\?text=/);
    const texto = decodeURIComponent(whatsappUrl.split("text=")[1]);
    expect(texto).toContain("Quiero consultar por un pedido web:");
    expect(texto).not.toContain(`#${id}`);
    expect(texto).toContain("• Lámpara — $ 45.000");

    const pedido = await env.DB.prepare("SELECT * FROM pedidos WHERE id = ?").bind(id).first();
    expect(pedido).toMatchObject({ nombre: "Ana", total: 45000, estado: "nuevo" });
    const items = await env.DB.prepare("SELECT obra_id FROM pedido_items WHERE pedido_id = ?")
      .bind(id)
      .all();
    expect(items.results.map((i) => i.obra_id)).toEqual([1, 4]);

    // Crear un pedido no cambia el estado de las obras.
    const obra = await env.DB.prepare("SELECT estado FROM obras WHERE id = 1").first();
    expect(obra?.estado).toBe("disponible");
  });

  it("rechaza obras que no están disponibles", async () => {
    const res = await pedir("/api/pedidos", json("POST", { ...datos, obraIds: [1, 3, 5, 99] }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ noDisponibles: [3, 5, 99] });
    const { total } = (await env.DB.prepare("SELECT count(*) AS total FROM pedidos").first())!;
    expect(total).toBe(0);
  });

  it("valida los datos y el campo trampa", async () => {
    const invalido = await pedir(
      "/api/pedidos",
      json("POST", { nombre: "", telefono: "x", obraIds: [] }),
    );
    expect(invalido.status).toBe(400);
    const cuerpo = (await invalido.json()) as { campos: Record<string, string> };
    expect(Object.keys(cuerpo.campos).sort()).toEqual(["nombre", "obraIds", "telefono"]);

    const bot = await pedir("/api/pedidos", json("POST", { ...datos, website: "http://spam" }));
    expect(bot.status).toBe(400);
  });

  it("limita la cantidad de pedidos por IP", async () => {
    const headers = { "CF-Connecting-IP": "10.0.0.1" };
    for (let i = 0; i < 5; i++) {
      expect((await pedir("/api/pedidos", json("POST", datos, headers))).status).toBe(201);
    }
    expect((await pedir("/api/pedidos", json("POST", datos, headers))).status).toBe(429);
    // Otra IP no se ve afectada.
    const otra = { "CF-Connecting-IP": "10.0.0.2" };
    expect((await pedir("/api/pedidos", json("POST", datos, otra))).status).toBe(201);
  });
});

describe("POST /api/consultas", () => {
  it("guarda la consulta", async () => {
    const res = await pedir(
      "/api/consultas",
      json("POST", { nombre: "Juan", contacto: "juan@mail.com", mensaje: "¿Hacés encargos?" }),
    );
    expect(res.status).toBe(201);
    const fila = await env.DB.prepare("SELECT * FROM consultas ORDER BY id DESC").first();
    expect(fila).toMatchObject({ nombre: "Juan", leida: 0 });
  });
});
