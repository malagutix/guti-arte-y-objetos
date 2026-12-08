import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { consultaLeidaSchema } from "@shared/schemas";
import { consultas } from "../../../db/schema";
import { ErrorApi, idParam, leerJson, validar } from "../../lib/errores";
import type { AppEnv } from "../../types";

export const adminConsultasRoutes = new Hono<AppEnv>()
  .get("/consultas", async (c) => {
    const filas = await c.get("db").select().from(consultas).orderBy(desc(consultas.id)).limit(300);
    return c.json(filas);
  })
  .patch("/consultas/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const { leida } = validar(consultaLeidaSchema, await leerJson(c.req));
    const [fila] = await c
      .get("db")
      .update(consultas)
      .set({ leida })
      .where(eq(consultas.id, id))
      .returning();
    if (!fila) throw new ErrorApi(404, { error: "No encontramos esa consulta." });
    return c.json(fila);
  });
