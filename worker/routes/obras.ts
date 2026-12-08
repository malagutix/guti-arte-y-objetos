import { and, asc, desc, eq, inArray, ne, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { filtrosObrasSchema } from "@shared/schemas";
import type { Medio, Obra, ObraResumen } from "@shared/tipos";
import { obraMedios, obras } from "../../db/schema";
import { ErrorApi, validar } from "../lib/errores";
import { aMedio } from "../lib/medios";
import type { AppEnv, DB } from "../types";

type FilaObra = typeof obras.$inferSelect;

export function aResumen(fila: FilaObra, imagen: Medio | null): ObraResumen {
  return {
    id: fila.id,
    slug: fila.slug,
    titulo: fila.titulo,
    categoria: fila.categoria,
    anio: fila.anio,
    precio: fila.precio,
    estado: fila.estado,
    destacada: fila.destacada,
    imagen,
  };
}

export function aObra(fila: FilaObra, medios: Medio[]): Obra {
  return {
    ...aResumen(fila, medios.find((m) => m.tipo === "imagen") ?? null),
    descripcion: fila.descripcion,
    materiales: fila.materiales,
    medidas: fila.medidas,
    orden: fila.orden,
    medios,
  };
}

/** Primera imagen de cada obra, en una sola consulta. */
export async function primerasImagenes(db: DB, ids: number[]): Promise<Map<number, Medio>> {
  const mapa = new Map<number, Medio>();
  if (ids.length === 0) return mapa;
  const filas = await db
    .select()
    .from(obraMedios)
    .where(and(inArray(obraMedios.obraId, ids), eq(obraMedios.tipo, "imagen")))
    .orderBy(asc(obraMedios.orden), asc(obraMedios.id));
  for (const fila of filas) {
    if (!mapa.has(fila.obraId)) mapa.set(fila.obraId, aMedio(fila));
  }
  return mapa;
}

/** Orden de las obras en los listados: primero `orden`, después las más nuevas. */
export const ordenObras = [asc(obras.orden), desc(obras.id)];

export async function buscarObraPublica(db: DB, slug: string): Promise<Obra | null> {
  const fila = await db.query.obras.findFirst({
    where: and(eq(obras.slug, slug), ne(obras.estado, "oculta")),
  });
  if (!fila) return null;
  const medios = await db
    .select()
    .from(obraMedios)
    .where(eq(obraMedios.obraId, fila.id))
    .orderBy(asc(obraMedios.orden), asc(obraMedios.id));
  return aObra(fila, medios.map(aMedio));
}

export const obrasRoutes = new Hono<AppEnv>()
  .get("/", async (c) => {
    const filtros = validar(filtrosObrasSchema, c.req.query());
    const db = c.get("db");

    const condiciones: SQL[] = [ne(obras.estado, "oculta")];
    if (filtros.estado) condiciones.push(eq(obras.estado, filtros.estado));
    if (filtros.destacada !== undefined) condiciones.push(eq(obras.destacada, filtros.destacada));
    if (filtros.categoria) condiciones.push(eq(obras.categoria, filtros.categoria));

    const filas = await db
      .select()
      .from(obras)
      .where(and(...condiciones))
      .orderBy(...ordenObras);
    const imagenes = await primerasImagenes(
      db,
      filas.map((f) => f.id),
    );

    return c.json(filas.map((f) => aResumen(f, imagenes.get(f.id) ?? null)));
  })
  .get("/:slug", async (c) => {
    const obra = await buscarObraPublica(c.get("db"), c.req.param("slug"));
    if (!obra) throw new ErrorApi(404, { error: "No encontramos esa obra." });
    return c.json(obra);
  });
