import { inArray } from "drizzle-orm";
import { Hono } from "hono";
import { pedidoInputSchema } from "@shared/schemas";
import type { PedidoCreado } from "@shared/tipos";
import { obras } from "../../db/schema";
import { ErrorApi, leerJson, validar } from "../lib/errores";
import { limitarPorIp } from "../lib/limite";
import { verificarTurnstile } from "../lib/turnstile";
import { mensajePedido, urlWhatsapp } from "../lib/whatsapp";
import type { AppEnv } from "../types";

export const pedidosRoutes = new Hono<AppEnv>().post("/", async (c) => {
  const datos = validar(pedidoInputSchema, await leerJson(c.req));
  await limitarPorIp(c, "pedido", 5, 10);
  await verificarTurnstile(c, datos.turnstileToken);

  const db = c.get("db");
  const filas = await db
    .select({ id: obras.id, titulo: obras.titulo, precio: obras.precio, estado: obras.estado })
    .from(obras)
    .where(inArray(obras.id, datos.obraIds));

  // Solo se pueden pedir obras disponibles (regla de negocio, sección 5 del plan).
  const disponibles = new Map(filas.filter((f) => f.estado === "disponible").map((f) => [f.id, f]));
  const noDisponibles = datos.obraIds.filter((id) => !disponibles.has(id));
  if (noDisponibles.length > 0) {
    throw new ErrorApi(409, {
      error:
        noDisponibles.length === 1
          ? "Una de las obras de tu pedido ya no está disponible."
          : "Algunas obras de tu pedido ya no están disponibles.",
      noDisponibles,
    });
  }

  const items = datos.obraIds.map((id) => disponibles.get(id)!);
  const precios = items.map((i) => i.precio).filter((p): p is number => p !== null);
  const total = precios.length > 0 ? precios.reduce((a, b) => a + b, 0) : null;

  // Pedido e items en un único batch (D1 lo ejecuta como una transacción).
  // Los items toman el id del pedido recién creado con max(id): dentro del batch
  // no puede colarse otro pedido.
  const stmtPedido = c.env.DB.prepare(
    "INSERT INTO pedidos (nombre, telefono, email, mensaje, total) VALUES (?, ?, ?, ?, ?) RETURNING id",
  ).bind(datos.nombre, datos.telefono, datos.email, datos.mensaje, total);
  const stmtItems = items.map((item) =>
    c.env.DB.prepare(
      "INSERT INTO pedido_items (pedido_id, obra_id, titulo, precio) VALUES ((SELECT max(id) FROM pedidos), ?, ?, ?)",
    ).bind(item.id, item.titulo, item.precio),
  );
  const [resultadoPedido] = await c.env.DB.batch<{ id: number }>([stmtPedido, ...stmtItems]);
  const id = resultadoPedido.results[0].id;

  const texto = mensajePedido({ id, nombre: datos.nombre, items, total, mensaje: datos.mensaje });
  const respuesta: PedidoCreado = { id, whatsappUrl: urlWhatsapp(c.env.WHATSAPP_NUMBER, texto) };
  return c.json(respuesta, 201);
});
