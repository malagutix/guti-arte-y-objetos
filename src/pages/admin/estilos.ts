import type { EstadoObra, EstadoPedido } from "@shared/constantes";

export const COLOR_ESTADO_OBRA: Record<EstadoObra, string> = {
  disponible: "bg-vidrio/15 text-vidrio",
  reservada: "bg-laton/20 text-[#6b531a]",
  vendida: "bg-oxido/15 text-oxido-oscuro",
  oculta: "bg-tinta/10 text-tinta-suave",
};

export const COLOR_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  nuevo: "bg-oxido text-white",
  contactado: "bg-laton/25 text-[#6b531a]",
  concretado: "bg-vidrio/15 text-vidrio",
  cancelado: "bg-tinta/10 text-tinta-suave",
};
