import { and, count, eq, gt, lt, sql } from "drizzle-orm";
import type { Context } from "hono";
import { intentos } from "../../db/schema";
import type { AppEnv } from "../types";
import { ErrorApi } from "./errores";

/** IP del cliente (Cloudflare la manda en CF-Connecting-IP; en local no existe). */
export function ipCliente(c: Context<AppEnv>): string {
  return c.req.header("CF-Connecting-IP") ?? "local";
}

/**
 * Límite simple por IP guardado en D1: como máximo `max` intentos de `accion`
 * en los últimos `minutos`. Si se supera, responde 429.
 */
export async function limitarPorIp(
  c: Context<AppEnv>,
  accion: string,
  max: number,
  minutos: number,
): Promise<void> {
  const db = c.get("db");
  const ip = ipCliente(c);
  const desde = sql`datetime('now', ${`-${minutos} minutes`})`;

  const [fila] = await db
    .select({ total: count() })
    .from(intentos)
    .where(and(eq(intentos.accion, accion), eq(intentos.ip, ip), gt(intentos.creadoEn, desde)));

  if ((fila?.total ?? 0) >= max) {
    throw new ErrorApi(429, {
      error: "Hiciste demasiados intentos seguidos. Esperá unos minutos y volvé a probar.",
    });
  }

  await db.batch([
    db.insert(intentos).values({ accion, ip }),
    // Limpieza: los intentos de más de un día ya no sirven.
    db.delete(intentos).where(lt(intentos.creadoEn, sql`datetime('now', '-1 day')`)),
  ]);
}
