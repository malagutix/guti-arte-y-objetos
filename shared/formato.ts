const numeroAR = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** 25000 → "$ 25.000". null → "Consultar precio". */
export function formatPrecio(precio: number | null | undefined): string {
  if (precio === null || precio === undefined) return "Consultar precio";
  return `$ ${numeroAR.format(precio)}`;
}

/** "Lámpara Faro N°2" → "lampara-faro-n-2" */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Fecha de SQLite ("2026-12-08 20:15:00", en UTC) → "8 dic 2026, 17:15" (hora de Argentina). */
export function formatFecha(fechaSqlite: string): string {
  const fecha = new Date(fechaSqlite.replace(" ", "T") + "Z");
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(fecha);
}
