export const ESTADOS_OBRA = ["disponible", "reservada", "vendida", "oculta"] as const;
export type EstadoObra = (typeof ESTADOS_OBRA)[number];

export const ESTADOS_PEDIDO = ["nuevo", "contactado", "concretado", "cancelado"] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const TIPOS_MEDIO = ["imagen", "video"] as const;
export type TipoMedio = (typeof TIPOS_MEDIO)[number];

// Secciones de la tienda. El valor es también la ruta de la sección (/piezas-unicas).
export const CATEGORIAS_OBRA = ["piezas-unicas", "utilitario-y-decoracion"] as const;
export type CategoriaObra = (typeof CATEGORIAS_OBRA)[number];

export const ETIQUETA_CATEGORIA_OBRA: Record<CategoriaObra, string> = {
  "piezas-unicas": "Piezas únicas",
  "utilitario-y-decoracion": "Utilitario y decoración",
};

export const ETIQUETA_ESTADO_OBRA: Record<EstadoObra, string> = {
  disponible: "Disponible",
  reservada: "Reservada",
  vendida: "Vendida",
  oculta: "Oculta",
};

export const ETIQUETA_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  concretado: "Concretado",
  cancelado: "Cancelado",
};

// Subida de archivos (sección 8 del plan).
export const TIPOS_IMAGEN_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"] as const;
export const TIPOS_VIDEO_PERMITIDOS = ["video/mp4"] as const;
export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024;
export const MAX_BYTES_VIDEO = 50 * 1024 * 1024;

// Cantidad máxima de obras en un mismo pedido.
export const MAX_OBRAS_POR_PEDIDO = 20;
