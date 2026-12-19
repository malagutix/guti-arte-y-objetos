/** URL de wa.me con el mensaje ya escrito (codificado con encodeURIComponent). */
export function urlWhatsapp(numero: string, texto?: string): string {
  const base = `https://wa.me/${numero.replace(/\D/g, "")}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}

/** Mensaje para consultar directamente por una obra. */
export function mensajeConsultaObra(titulo: string, url: string): string {
  return `¡Hola Guti! Quería consultarte por la obra "${titulo}": ${url}`;
}

/**
 * Normaliza un teléfono argentino para wa.me (formato 549 + código de área + número).
 * Devuelve null si no se puede deducir con seguridad.
 */
export function telefonoParaWhatsapp(telefono: string): string | null {
  let d = telefono.replace(/\D/g, "");
  if (d.startsWith("549") && d.length === 13) return d;
  if (d.startsWith("54") && d.length === 12) return `549${d.slice(2)}`;
  if (d.startsWith("0")) d = d.slice(1);
  // Código de área + "15" + número (ej. 223 15 603 1432): se saca el 15.
  const conQuince = d.match(/^(\d{2,4})15(\d{6,8})$/);
  if (conQuince && conQuince[1].length + conQuince[2].length === 10)
    d = conQuince[1] + conQuince[2];
  if (d.length === 10) return `549${d}`;
  // Número local de Mar del Plata sin característica (ej. 15 603 1432 o 603 1432).
  if (d.length === 9 && d.startsWith("15")) return `549223${d.slice(2)}`;
  if (d.length === 7) return `549223${d}`;
  return null;
}
