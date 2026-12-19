// Formas de las respuestas de la API.
import type { CategoriaObra, EstadoObra, EstadoPedido, TipoMedio } from "./constantes";

export interface Medio {
  id: number;
  tipo: TipoMedio;
  /** URL del archivo (servido por /media/*). */
  url: string;
  /** URL de la miniatura, si existe. */
  urlMini: string | null;
  alt: string | null;
  ancho: number | null;
  alto: number | null;
  orden: number;
}

/** Obra en listados (galería, destacadas). */
export interface ObraResumen {
  id: number;
  slug: string;
  titulo: string;
  categoria: CategoriaObra | null;
  anio: number | null;
  precio: number | null;
  estado: EstadoObra;
  destacada: boolean;
  /** Primera imagen de la obra. */
  imagen: Medio | null;
}

/** Obra completa (detalle). */
export interface Obra extends ObraResumen {
  descripcion: string | null;
  materiales: string | null;
  medidas: string | null;
  orden: number;
  medios: Medio[];
}

export interface PedidoCreado {
  id: number;
  whatsappUrl: string;
}

export interface PedidoItem {
  obraId: number;
  titulo: string;
  precio: number | null;
  /** Slug actual de la obra (null si la obra ya no existe). */
  slug: string | null;
  estadoObra: EstadoObra | null;
}

export interface Pedido {
  id: number;
  nombre: string;
  telefono: string;
  email: string | null;
  mensaje: string | null;
  total: number | null;
  estado: EstadoPedido;
  creadoEn: string;
  items: PedidoItem[];
}

export interface Consulta {
  id: number;
  nombre: string;
  contacto: string;
  mensaje: string;
  leida: boolean;
  creadoEn: string;
}

export interface SiteConfig {
  whatsappNumber: string;
  instagramUrl: string;
  catalogoUrl: string;
  turnstileSiteKey: string;
}

/** Cuerpo de las respuestas de error de la API. */
export interface ApiErrorBody {
  error: string;
  campos?: Record<string, string>;
  /** Ids de obras que ya no se pueden pedir (POST /api/pedidos). */
  noDisponibles?: number[];
}
