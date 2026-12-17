import { Hono } from "hono";
import { consultaInputSchema } from "@shared/schemas";
import { consultas } from "../../db/schema";
import { leerJson, validar } from "../lib/errores";
import { limitarPorIp } from "../lib/limite";
import { verificarTurnstile } from "../lib/turnstile";
import type { AppEnv } from "../types";

export const consultasRoutes = new Hono<AppEnv>().post("/", async (c) => {
  const datos = validar(consultaInputSchema, await leerJson(c.req));
  await limitarPorIp(c, "consulta", 5, 10);
  await verificarTurnstile(c, datos.turnstileToken);

  await c
    .get("db")
    .insert(consultas)
    .values({ nombre: datos.nombre, contacto: datos.contacto, mensaje: datos.mensaje });

  return c.json({ ok: true }, 201);
});
