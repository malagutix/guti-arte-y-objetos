import { env } from "cloudflare:test";
import { exports } from "cloudflare:workers";

export const BASE = "http://localhost";

/** Hace un request al Worker completo (como lo haría el navegador). */
export function pedir(ruta: string, init: RequestInit = {}) {
  return exports.default.fetch(new Request(`${BASE}${ruta}`, init));
}

export function json(
  method: string,
  datos: unknown,
  headers: Record<string, string> = {},
): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json", Origin: BASE, ...headers },
    body: JSON.stringify(datos),
  };
}

/** Carga obras de ejemplo con distintos estados. */
export async function cargarObras() {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM pedido_items"),
    env.DB.prepare("DELETE FROM pedidos"),
    env.DB.prepare("DELETE FROM obra_medios"),
    env.DB.prepare("DELETE FROM obras"),
    env.DB.prepare("DELETE FROM intentos"),
    env.DB.prepare(
      `INSERT INTO obras (id, slug, titulo, precio, estado, destacada, orden, categoria) VALUES
        (1, 'lampara', 'Lámpara', 45000, 'disponible', 1, 1, 'utilitario-y-decoracion'),
        (2, 'pez', 'Pez', 28000, 'disponible', 0, 2, 'piezas-unicas'),
        (3, 'ciudad', 'Ciudad', 35000, 'vendida', 0, 3, 'piezas-unicas'),
        (4, 'reloj', 'Reloj', NULL, 'disponible', 1, 4, 'utilitario-y-decoracion'),
        (5, 'secreta', 'Secreta', 10000, 'oculta', 1, 5, NULL)`,
    ),
    env.DB.prepare(
      `INSERT INTO obra_medios (obra_id, r2_key, r2_key_mini, tipo, orden) VALUES
        (1, 'seed/b.webp', NULL, 'imagen', 1),
        (1, 'seed/a.webp', NULL, 'imagen', 0),
        (1, 'seed/v.mp4', NULL, 'video', 2),
        (4, 'seed/reloj.mp4', 'seed/reloj-portada.webp', 'video', 0)`,
    ),
  ]);
}
