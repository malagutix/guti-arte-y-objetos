import type { z } from "zod";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { erroresPorCampo } from "@shared/schemas";
import type { ApiErrorBody } from "@shared/tipos";

/** Error con respuesta JSON controlada. Lo atrapa app.onError en worker/index.ts. */
export class ErrorApi extends Error {
  constructor(
    public status: ContentfulStatusCode,
    public body: ApiErrorBody,
  ) {
    super(body.error);
  }
}

/** Valida `datos` con un esquema Zod. Si no pasa, responde 400 con los errores por campo. */
export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.output<T> {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    throw new ErrorApi(400, {
      error: "Revisá los datos ingresados.",
      campos: erroresPorCampo(resultado.error),
    });
  }
  return resultado.data;
}

/** Lee el body JSON; si no es JSON válido responde 400. */
export async function leerJson(req: { json: () => Promise<unknown> }): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ErrorApi(400, { error: "El cuerpo de la solicitud no es JSON válido." });
  }
}

/** Convierte un parámetro de ruta en id numérico; si no lo es, 404. */
export function idParam(valor: string): number {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) throw new ErrorApi(404, { error: "No encontrado." });
  return id;
}
