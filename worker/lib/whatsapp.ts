import { formatPrecio } from "@shared/formato";

export { urlWhatsapp } from "@shared/whatsapp";

export interface DatosMensajePedido {
  id: number;
  nombre: string;
  items: { titulo: string; precio: number | null }[];
  total: number | null;
  mensaje?: string | null;
}

/** Arma el texto del pedido que el cliente le manda a Guti por WhatsApp. */
export function mensajePedido(datos: DatosMensajePedido): string {
  const lineas = [`Hola Guti! Soy ${datos.nombre}. Hice el pedido #${datos.id} desde la web:`];
  for (const item of datos.items) {
    lineas.push(`• ${item.titulo} — ${formatPrecio(item.precio)}`);
  }
  const hayPrecioAConsultar = datos.items.some((i) => i.precio === null);
  if (datos.total !== null && datos.total > 0) {
    lineas.push(
      `Total: ${formatPrecio(datos.total)}${hayPrecioAConsultar ? " + obras a consultar" : ""}`,
    );
  }
  if (datos.mensaje) lineas.push("", datos.mensaje);
  return lineas.join("\n");
}
