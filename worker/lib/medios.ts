import type { Medio } from "@shared/tipos";
import type { obraMedios } from "../../db/schema";

type FilaMedio = typeof obraMedios.$inferSelect;

export function urlMedio(r2Key: string): string {
  return `/media/${r2Key}`;
}

export function aMedio(fila: FilaMedio): Medio {
  return {
    id: fila.id,
    tipo: fila.tipo,
    url: urlMedio(fila.r2Key),
    urlMini: fila.r2KeyMini ? urlMedio(fila.r2KeyMini) : null,
    alt: fila.alt,
    ancho: fila.ancho,
    alto: fila.alto,
    orden: fila.orden,
  };
}

/** Convierte la portada de un video en una imagen para usarla en tarjetas y Open Graph. */
export function aPortada(fila: FilaMedio): Medio | null {
  const medio = aMedio(fila);
  if (medio.tipo === "imagen") return medio;
  if (!fila.r2KeyMini) return null;
  return {
    ...medio,
    tipo: "imagen",
    url: urlMedio(fila.r2KeyMini),
    urlMini: null,
    ancho: null,
    alto: null,
  };
}

/** Claves de R2 de un medio (archivo principal y miniatura). */
export function clavesR2(fila: Pick<FilaMedio, "r2Key" | "r2KeyMini">): string[] {
  return fila.r2KeyMini ? [fila.r2Key, fila.r2KeyMini] : [fila.r2Key];
}
