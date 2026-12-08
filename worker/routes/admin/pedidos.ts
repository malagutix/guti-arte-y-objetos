import { desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { ESTADOS_PEDIDO } from "@shared/constantes";
import { pedidoEstadoSchema } from "@shared/schemas";
import type { Pedido } from "@shared/tipos";
import { z } from "zod";
import { obras, pedidoItems, pedidos } from "../../../db/schema";
import { ErrorApi, idParam, leerJson, validar } from "../../lib/errores";
import type { AppEnv, DB } from "../../types";

async function conItems(db: DB, filas: (typeof pedidos.$inferSelect)[]): Promise<Pedido[]> {
  if (filas.length === 0) return [];
  const items = await db
    .select({
      pedidoId: pedidoItems.pedidoId,
      obraId: pedidoItems.obraId,
      titulo: pedidoItems.titulo,
      precio: pedidoItems.precio,
      slug: obras.slug,
      estadoObra: obras.estado,
    })
    .from(pedidoItems)
    .leftJoin(obras, eq(obras.id, pedidoItems.obraId))
    .where(
      inArray(
        pedidoItems.pedidoId,
        filas.map((f) => f.id),
      ),
    );

  return filas.map((f) => ({
    ...f,
    items: items.filter((i) => i.pedidoId === f.id).map(({ pedidoId: _, ...item }) => item),
  }));
}

export const adminPedidosRoutes = new Hono<AppEnv>()
  .get("/pedidos", async (c) => {
    const { estado } = validar(
      z.object({ estado: z.enum(ESTADOS_PEDIDO).optional() }),
      c.req.query(),
    );
    const db = c.get("db");
    const filas = await db
      .select()
      .from(pedidos)
      .where(estado ? eq(pedidos.estado, estado) : undefined)
      .orderBy(desc(pedidos.id))
      .limit(300);
    return c.json(await conItems(db, filas));
  })
  .patch("/pedidos/:id", async (c) => {
    const id = idParam(c.req.param("id"));
    const { estado, marcarVendidas } = validar(pedidoEstadoSchema, await leerJson(c.req));
    const db = c.get("db");

    const [fila] = await db.update(pedidos).set({ estado }).where(eq(pedidos.id, id)).returning();
    if (!fila) throw new ErrorApi(404, { error: "No encontramos ese pedido." });

    // Al concretar la venta, se pueden marcar sus obras como vendidas.
    if (estado === "concretado" && marcarVendidas) {
      const items = await db
        .select({ obraId: pedidoItems.obraId })
        .from(pedidoItems)
        .where(eq(pedidoItems.pedidoId, id));
      if (items.length > 0) {
        await db
          .update(obras)
          .set({ estado: "vendida" })
          .where(
            inArray(
              obras.id,
              items.map((i) => i.obraId),
            ),
          );
      }
    }

    const [pedido] = await conItems(db, [fila]);
    return c.json(pedido);
  });
