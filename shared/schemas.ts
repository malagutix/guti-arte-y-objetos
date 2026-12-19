// Esquemas Zod compartidos por el front y la API: son el contrato entre ambos.
import { z } from "zod";
import es from "zod/v4/locales/es.js";
import { CATEGORIAS_OBRA, ESTADOS_OBRA, ESTADOS_PEDIDO, MAX_OBRAS_POR_PEDIDO } from "./constantes";

// Mensajes de error genéricos de Zod en español.
z.config(es());

/** Texto obligatorio: recorta espacios y exige un largo mínimo y máximo. */
const texto = (min: number, max: number, completar: string, etiqueta: string) =>
  z
    .string({ error: `Completá ${completar}.` })
    .trim()
    .min(1, `Completá ${completar}.`)
    .min(min, `${etiqueta} es muy corto.`)
    .max(max, `${etiqueta} es demasiado largo (máximo ${max} caracteres).`);

/** Texto opcional: un string vacío cuenta como "no lo completó" y se guarda como null. */
const textoOpcional = (max: number, campo: string) =>
  z
    .string()
    .trim()
    .max(max, `${campo} es demasiado largo (máximo ${max} caracteres).`)
    .nullish()
    .transform((v) => (v ? v : null));

// Campo trampa para bots: los humanos no lo ven, así que tiene que llegar vacío.
const honeypot = z.string().max(0, "Solicitud inválida.").optional();

const telefono = z
  .string({ error: "Completá tu teléfono." })
  .trim()
  .min(1, "Completá tu teléfono.")
  .regex(/^\+?[\d\s()-]{6,25}$/, "Revisá el teléfono: usá solo números (podés incluir el 223).");

// ─── Público ────────────────────────────────────────────────────────────────

export const pedidoInputSchema = z.object({
  nombre: texto(2, 80, "tu nombre", "El nombre"),
  telefono,
  email: z
    .union([z.literal(""), z.email("Revisá el email.").max(120)])
    .nullish()
    .transform((v) => (v ? v : null)),
  mensaje: textoOpcional(1000, "El mensaje"),
  obraIds: z
    .array(z.number().int().positive())
    .min(1, "El pedido está vacío.")
    .max(MAX_OBRAS_POR_PEDIDO, `Podés pedir hasta ${MAX_OBRAS_POR_PEDIDO} obras por vez.`)
    .transform((ids) => [...new Set(ids)]),
  website: honeypot,
  turnstileToken: z.string().trim().min(1).max(2048).optional().nullable(),
});
export type PedidoInput = z.input<typeof pedidoInputSchema>;

export const consultaInputSchema = z.object({
  nombre: texto(2, 80, "tu nombre", "El nombre"),
  contacto: texto(6, 120, "un teléfono o email", "El contacto"),
  mensaje: texto(5, 2000, "el mensaje", "El mensaje"),
  website: honeypot,
  turnstileToken: z.string().trim().min(1).max(2048).optional().nullable(),
});
export type ConsultaInput = z.input<typeof consultaInputSchema>;

export const filtrosObrasSchema = z.object({
  estado: z.enum(["disponible", "reservada", "vendida"]).optional(),
  destacada: z
    .enum(["1", "0", "true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "1" || v === "true")),
  categoria: z.enum(CATEGORIAS_OBRA).optional(),
});

// ─── Admin ──────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  password: z.string().min(1, "Ingresá la contraseña.").max(200),
});

export const obraInputSchema = z.object({
  titulo: texto(1, 120, "el título", "El título"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "El slug solo puede tener letras, números y guiones.")
    .or(z.literal(""))
    .nullish()
    .transform((v) => (v ? v : null)),
  descripcion: textoOpcional(4000, "La descripción"),
  materiales: textoOpcional(500, "Los materiales"),
  medidas: textoOpcional(120, "Las medidas"),
  anio: z
    .union([
      z.number().int().min(1950).max(2100),
      z
        .string()
        .trim()
        .regex(/^\d{4}$/, "Revisá el año.")
        .transform((valor) => Number(valor)),
      z.literal(""),
      z.null(),
    ])
    .transform((valor) => (valor === "" || valor == null ? null : valor))
    .pipe(z.union([z.number().int().min(1950).max(2100), z.null()])),
  categoria: z.enum(CATEGORIAS_OBRA, "Elegí la sección de la obra."),
  precio: z
    .number()
    .int("El precio va sin decimales.")
    .min(0, "El precio no puede ser negativo.")
    .max(1_000_000_000)
    .nullable(),
  estado: z.enum(ESTADOS_OBRA),
  destacada: z.boolean(),
  orden: z.number().int().min(-10000).max(10000),
});
export type ObraInput = z.input<typeof obraInputSchema>;

export const ordenMediosSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(100),
});

export const pedidoEstadoSchema = z.object({
  estado: z.enum(ESTADOS_PEDIDO),
  /** Solo se tiene en cuenta si el estado es "concretado". */
  marcarVendidas: z.boolean().optional(),
});
export type PedidoEstadoInput = z.input<typeof pedidoEstadoSchema>;

export const consultaLeidaSchema = z.object({ leida: z.boolean() });

/** Convierte los errores de Zod en { campo: "mensaje" } para mostrarlos en los formularios. */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "_");
    salida[campo] ??= issue.message;
  }
  return salida;
}
