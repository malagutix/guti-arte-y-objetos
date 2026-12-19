import { and, asc, count, eq, inArray, max, ne, sql } from "drizzle-orm";
import { Hono } from "hono";
import {
  MAX_BYTES_IMAGEN,
  MAX_BYTES_VIDEO,
  TIPOS_IMAGEN_PERMITIDOS,
  TIPOS_VIDEO_PERMITIDOS,
} from "@shared/constantes";
import { slugify } from "@shared/formato";
import { obraInputSchema, ordenMediosSchema } from "@shared/schemas";
import { z } from "zod";
import { obraMedios, obras, pedidoItems } from "../../../db/schema";
import { ErrorApi, idParam, leerJson, validar } from "../../lib/errores";
import { aMedio, clavesR2 } from "../../lib/medios";
import type { AppEnv, DB } from "../../types";
import { aObra, aResumen, ordenObras, primerasImagenes } from "../obras";

const MAX_BYTES_MINI = 2 * 1024 * 1024;
const EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
};

function tieneFirmaPermitida(bytes: Uint8Array, tipo: string): boolean {
  if (tipo === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (tipo === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (tipo === "image/webp") {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }
  if (tipo === "video/mp4") {
    if (bytes.length < 12) return false;
    const inicio = String.fromCharCode(...bytes.slice(4, 8));
    return inicio === "ftyp";
  }
  return false;
}

/** Devuelve un slug libre: si "lampara" existe, prueba "lampara-2", "lampara-3"... */
async function slugLibre(db: DB, base: string, excluirId?: number): Promise<string> {
  const raiz = base || "obra";
  for (let n = 1; n < 100; n++) {
    const candidato = n === 1 ? raiz : `${raiz}-${n}`;
    const existente = await db
      .select({ id: obras.id })
      .from(obras)
      .where(
        excluirId
          ? and(eq(obras.slug, candidato), ne(obras.id, excluirId))
          : eq(obras.slug, candidato),
      )
      .get();
    if (!existente) return candidato;
  }
  return `${raiz}-${crypto.randomUUID().slice(0, 8)}`;
}

async function obraCompleta(db: DB, id: number) {
  const fila = await db.query.obras.findFirst({ where: eq(obras.id, id) });
  if (!fila) throw new ErrorApi(404, { error: "No encontramos esa obra." });
  const medios = await db
    .select()
    .from(obraMedios)
    .where(eq(obraMedios.obraId, id))
    .orderBy(asc(obraMedios.orden), asc(obraMedios.id));
  return aObra(fila, medios.map(aMedio));
}

function numeroOpcional(valor: string | File | null): number | null {
  const n = Number(valor);
  return valor !== null && Number.isInteger(n) && n > 0 && n < 20000 ? n : null;
}

export const adminObrasRoutes = new Hono<AppEnv>()
  // Todas las obras, incluidas las ocultas.
  .get("/obras", async (c) => {
    const db = c.get("db");
    const filas = await db
      .select()
      .from(obras)
      .orderBy(...ordenObras);
    const imagenes = await primerasImagenes(
      db,
      filas.map((f) => f.id),
    );
    return c.json(filas.map((f) => aResumen(f, imagenes.get(f.id) ?? null)));
  })
  .get("/obras/:id", async (c) => {
    return c.json(await obraCompleta(c.get("db"), idParam(c.req.param("id"))));
  })
  .post("/obras", async (c) => {
    const datos = validar(obraInputSchema, await leerJson(c.req));
    const db = c.get("db");
    const slug = await slugLibre(db, datos.slug ?? slugify(datos.titulo));
    const [nueva] = await db
      .insert(obras)
      .values({ ...datos, slug })
      .returning({ id: obras.id });
    return c.json(await obraCompleta(db, nueva.id), 201);
  })
  .put("/obras/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const datos = validar(obraInputSchema, await leerJson(c.req));
    const db = c.get("db");
    const actual = await db.select({ slug: obras.slug }).from(obras).where(eq(obras.id, id)).get();
    if (!actual) throw new ErrorApi(404, { error: "No encontramos esa obra." });

    const slug = datos.slug ? await slugLibre(db, datos.slug, id) : actual.slug;
    await db
      .update(obras)
      .set({ ...datos, slug, actualizadoEn: sql`(datetime('now'))` })
      .where(eq(obras.id, id));
    return c.json(await obraCompleta(db, id));
  })
  .delete("/obras/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const db = c.get("db");

    // Las obras con pedidos no se borran, para no perder el historial: se ocultan.
    const [conPedidos] = await db
      .select({ total: count() })
      .from(pedidoItems)
      .where(eq(pedidoItems.obraId, id));
    if (conPedidos.total > 0) {
      throw new ErrorApi(409, {
        error:
          "Esta obra figura en pedidos, así que no se puede borrar. Cambiale el estado a «Oculta» para sacarla de la web.",
      });
    }

    const medios = await db.select().from(obraMedios).where(eq(obraMedios.obraId, id));
    const claves = medios.flatMap(clavesR2);
    if (claves.length > 0) await c.env.MEDIA.delete(claves);
    await db.delete(obras).where(eq(obras.id, id)); // los medios se borran en cascada
    return c.body(null, 204);
  })

  // ─── Medios ──────────────────────────────────────────────────────────────
  .post("/obras/:id/medios", async (c) => {
    const obraId = idParam(c.req.param("id"));
    const db = c.get("db");
    const existe = await db.select({ id: obras.id }).from(obras).where(eq(obras.id, obraId)).get();
    if (!existe) throw new ErrorApi(404, { error: "No encontramos esa obra." });

    const form = await c.req.formData().catch(() => {
      throw new ErrorApi(400, { error: "No llegó ningún archivo." });
    });
    const archivo = form.get("archivo");
    if (!(archivo instanceof File)) throw new ErrorApi(400, { error: "No llegó ningún archivo." });

    const esImagen = (TIPOS_IMAGEN_PERMITIDOS as readonly string[]).includes(archivo.type);
    const esVideo = (TIPOS_VIDEO_PERMITIDOS as readonly string[]).includes(archivo.type);
    if (!esImagen && !esVideo) {
      throw new ErrorApi(415, { error: "Solo se aceptan imágenes JPG, PNG o WebP y videos MP4." });
    }
    const maximo = esImagen ? MAX_BYTES_IMAGEN : MAX_BYTES_VIDEO;
    if (archivo.size > maximo) {
      throw new ErrorApi(413, {
        error: `El archivo es muy pesado (máximo ${maximo / 1024 / 1024} MB).`,
      });
    }

    const firma = new Uint8Array(await archivo.slice(0, 32).arrayBuffer());
    if (!tieneFirmaPermitida(firma, archivo.type)) {
      throw new ErrorApi(415, { error: "El contenido no coincide con una imagen o video válido." });
    }

    // La miniatura la genera el navegador del admin (ver src/lib/imagenes.ts y videos.ts).
    const mini = form.get("mini");
    const tieneMini =
      (esImagen || esVideo) &&
      mini instanceof File &&
      (TIPOS_IMAGEN_PERMITIDOS as readonly string[]).includes(mini.type) &&
      mini.size <= MAX_BYTES_MINI;
    if (mini instanceof File && mini.size > 0) {
      const miniFirma = new Uint8Array(await mini.slice(0, 32).arrayBuffer());
      if (
        !tieneFirmaPermitida(miniFirma, mini.type) ||
        !(TIPOS_IMAGEN_PERMITIDOS as readonly string[]).includes(mini.type)
      ) {
        throw new ErrorApi(415, { error: "La miniatura no contiene una imagen válida." });
      }
    }
    if (esVideo && !tieneMini) {
      throw new ErrorApi(400, {
        error: "No se pudo crear la vista previa del video. Probá subirlo de nuevo.",
      });
    }

    // Nunca se usa el nombre del archivo del usuario: la clave lleva un UUID.
    const uuid = crypto.randomUUID();
    const r2Key = `obras/${obraId}/${uuid}.${EXTENSION[archivo.type]}`;
    const r2KeyMini = tieneMini ? `obras/${obraId}/${uuid}-mini.${EXTENSION[mini.type]}` : null;

    await c.env.MEDIA.put(r2Key, archivo, {
      httpMetadata: { contentType: archivo.type },
    });
    if (tieneMini && r2KeyMini) {
      await c.env.MEDIA.put(r2KeyMini, mini, { httpMetadata: { contentType: mini.type } });
    }

    const altTexto = form.get("alt");
    const [{ ultimo }] = await db
      .select({ ultimo: max(obraMedios.orden) })
      .from(obraMedios)
      .where(eq(obraMedios.obraId, obraId));

    const [fila] = await db
      .insert(obraMedios)
      .values({
        obraId,
        r2Key,
        r2KeyMini,
        tipo: esImagen ? "imagen" : "video",
        alt: typeof altTexto === "string" && altTexto.trim() ? altTexto.trim().slice(0, 300) : null,
        ancho: numeroOpcional(form.get("ancho")),
        alto: numeroOpcional(form.get("alto")),
        orden: (ultimo ?? -1) + 1,
      })
      .returning();
    return c.json(aMedio(fila), 201);
  })
  .put("/obras/:id/medios/orden", async (c) => {
    const obraId = idParam(c.req.param("id"));
    const { ids } = validar(ordenMediosSchema, await leerJson(c.req));
    const db = c.get("db");

    const propios = await db
      .select({ id: obraMedios.id })
      .from(obraMedios)
      .where(and(eq(obraMedios.obraId, obraId), inArray(obraMedios.id, ids)));
    if (propios.length !== new Set(ids).size) {
      throw new ErrorApi(400, { error: "Algunos medios no pertenecen a esta obra." });
    }

    const [primero, ...resto] = ids.map((id, orden) =>
      db.update(obraMedios).set({ orden }).where(eq(obraMedios.id, id)),
    );
    await db.batch([primero, ...resto]);
    return c.json((await obraCompleta(db, obraId)).medios);
  })
  .patch("/medios/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const { alt } = validar(z.object({ alt: z.string().trim().max(300) }), await leerJson(c.req));
    const db = c.get("db");
    const [fila] = await db
      .update(obraMedios)
      .set({ alt: alt || null })
      .where(eq(obraMedios.id, id))
      .returning();
    if (!fila) throw new ErrorApi(404, { error: "No encontramos ese archivo." });
    return c.json(aMedio(fila));
  })
  .delete("/medios/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const db = c.get("db");
    const fila = await db.select().from(obraMedios).where(eq(obraMedios.id, id)).get();
    if (!fila) throw new ErrorApi(404, { error: "No encontramos ese archivo." });
    await c.env.MEDIA.delete(clavesR2(fila));
    await db.delete(obraMedios).where(eq(obraMedios.id, id));
    return c.body(null, 204);
  });
