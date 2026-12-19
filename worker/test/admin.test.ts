import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import type { Medio, Obra, Pedido, PedidoCreado } from "@shared/tipos";
import { PASSWORD_TEST } from "./constantes";
import { BASE, cargarObras, json, pedir } from "./helpers";

beforeEach(cargarObras);

async function iniciarSesion(): Promise<string> {
  const res = await pedir("/api/admin/login", json("POST", { password: PASSWORD_TEST }));
  expect(res.status).toBe(200);
  const cookie = res.headers.get("Set-Cookie") ?? "";
  expect(cookie).toMatch(/HttpOnly/);
  expect(cookie).toMatch(/SameSite=Strict/);
  return cookie.split(";")[0];
}

describe("autenticación", () => {
  it("protege las rutas del admin", async () => {
    expect((await pedir("/api/admin/me")).status).toBe(401);
    expect((await pedir("/api/admin/obras")).status).toBe(401);
    const falsa = { headers: { Cookie: "guti_sesion=token.falso.123" } };
    expect((await pedir("/api/admin/me", falsa)).status).toBe(401);
  });

  it("rechaza una contraseña incorrecta", async () => {
    const res = await pedir("/api/admin/login", json("POST", { password: "otra" }));
    expect(res.status).toBe(401);
  });

  it("da acceso con la contraseña correcta", async () => {
    const cookie = await iniciarSesion();
    expect((await pedir("/api/admin/me", { headers: { Cookie: cookie } })).status).toBe(200);
  });

  it("limita las sesiones administrativas a ocho horas", async () => {
    const res = await pedir("/api/admin/login", json("POST", { password: PASSWORD_TEST }));
    expect(res.headers.get("Set-Cookie")).toMatch(/Max-Age=28800/);
  });
});

describe("admin de obras", () => {
  it("crea, edita y borra una obra con sus medios", async () => {
    const cookie = await iniciarSesion();
    const datos = {
      titulo: "Lámpara",
      slug: "",
      descripcion: "",
      materiales: "Latas",
      medidas: null,
      anio: "2025",
      categoria: "utilitario-y-decoracion",
      precio: 1000,
      estado: "oculta",
      destacada: false,
      orden: 0,
    };
    const creada = await pedir("/api/admin/obras", json("POST", datos, { Cookie: cookie }));
    expect(creada.status).toBe(201);
    const obra = (await creada.json()) as Obra;
    expect(obra.slug).toBe("lampara-2"); // "lampara" ya existe
    expect(obra.descripcion).toBeNull();

    const editada = await pedir(
      `/api/admin/obras/${obra.id}`,
      json("PUT", { ...datos, titulo: "Lámpara azul", precio: null }, { Cookie: cookie }),
    );
    expect(((await editada.json()) as Obra).precio).toBeNull();

    // Subida de un archivo.
    const form = new FormData();
    const webpValido = new Uint8Array([82, 73, 70, 70, 16, 0, 0, 0, 87, 69, 66, 80, 32, 0, 0, 0]);
    form.append("archivo", new File([webpValido], "foto.webp", { type: "image/webp" }));
    form.append("ancho", "1600");
    form.append("alto", "1200");
    const subida = await pedir(`/api/admin/obras/${obra.id}/medios`, {
      method: "POST",
      body: form,
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(subida.status).toBe(201);
    const medio = (await subida.json()) as Medio;
    expect(medio.url).toMatch(new RegExp(`^/media/obras/${obra.id}/[0-9a-f-]{36}\\.webp$`));
    const clave = medio.url.replace("/media/", "");
    expect(await env.MEDIA.head(clave)).not.toBeNull();

    // Los videos guardan una portada del primer frame.
    const video = new FormData();
    const mp4Valido = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 0, 0, 0, 0]);
    video.append("archivo", new File([mp4Valido], "video.mp4", { type: "video/mp4" }));
    video.append("mini", new File([webpValido], "portada.webp", { type: "image/webp" }));
    const videoSubido = await pedir(`/api/admin/obras/${obra.id}/medios`, {
      method: "POST",
      body: video,
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(videoSubido.status).toBe(201);
    const medioVideo = (await videoSubido.json()) as Medio;
    expect(medioVideo.tipo).toBe("video");
    expect(medioVideo.urlMini).toMatch(
      new RegExp(`^/media/obras/${obra.id}/[0-9a-f-]{36}-mini\\.webp$`),
    );
    const clavePortada = medioVideo.urlMini!.replace("/media/", "");
    expect(await env.MEDIA.head(clavePortada)).not.toBeNull();

    // Un video sin portada no se guarda.
    const sinPortada = new FormData();
    sinPortada.append("archivo", new File([mp4Valido], "video.mp4", { type: "video/mp4" }));
    const rechazoVideo = await pedir(`/api/admin/obras/${obra.id}/medios`, {
      method: "POST",
      body: sinPortada,
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(rechazoVideo.status).toBe(400);

    // Tipos no permitidos.
    const svg = new FormData();
    svg.append("archivo", new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }));
    const rechazo = await pedir(`/api/admin/obras/${obra.id}/medios`, {
      method: "POST",
      body: svg,
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(rechazo.status).toBe(415);

    // Un archivo declarado como imagen pero sin firma real también se rechaza.
    const falso = new FormData();
    falso.append("archivo", new File(["texto"], "falsa.jpg", { type: "image/jpeg" }));
    const falsoRes = await pedir(`/api/admin/obras/${obra.id}/medios`, {
      method: "POST",
      body: falso,
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(falsoRes.status).toBe(415);

    // Borrar la obra borra también sus archivos en R2.
    const borrado = await pedir(`/api/admin/obras/${obra.id}`, {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(borrado.status).toBe(204);
    expect(await env.MEDIA.head(clave)).toBeNull();
  });

  it("exige que la obra esté en una de las dos secciones", async () => {
    const cookie = await iniciarSesion();
    const datos = {
      titulo: "Sin sección",
      estado: "oculta",
      destacada: false,
      orden: 0,
      precio: null,
      anio: null,
    };
    for (const categoria of [undefined, "", "Lámparas"]) {
      const res = await pedir(
        "/api/admin/obras",
        json("POST", { ...datos, categoria }, { Cookie: cookie }),
      );
      expect(res.status).toBe(400);
      const cuerpo = (await res.json()) as { campos: Record<string, string> };
      expect(cuerpo.campos.categoria).toBe("Elegí la sección de la obra.");
    }
  });

  it("no deja borrar obras que tienen pedidos", async () => {
    const cookie = await iniciarSesion();
    await pedir(
      "/api/pedidos",
      json("POST", { nombre: "Ana", telefono: "2235551234", obraIds: [2] }),
    );
    const res = await pedir("/api/admin/obras/2", {
      method: "DELETE",
      headers: { Cookie: cookie, Origin: BASE },
    });
    expect(res.status).toBe(409);
  });
});

describe("admin de pedidos", () => {
  it("concreta un pedido y marca sus obras como vendidas", async () => {
    const cookie = await iniciarSesion();
    const creado = await pedir(
      "/api/pedidos",
      json("POST", { nombre: "Ana", telefono: "2235551234", obraIds: [1, 2] }),
    );
    const { id } = (await creado.json()) as PedidoCreado;

    const lista = (await (
      await pedir("/api/admin/pedidos?estado=nuevo", { headers: { Cookie: cookie } })
    ).json()) as Pedido[];
    expect(lista.map((p) => p.id)).toEqual([id]);
    expect(lista[0].items).toHaveLength(2);

    const res = await pedir(
      `/api/admin/pedidos/${id}`,
      json("PATCH", { estado: "concretado", marcarVendidas: true }, { Cookie: cookie }),
    );
    expect(res.status).toBe(200);
    const pedido = (await res.json()) as Pedido;
    expect(pedido.estado).toBe("concretado");
    expect(pedido.items.map((i) => i.estadoObra)).toEqual(["vendida", "vendida"]);
  });
});
