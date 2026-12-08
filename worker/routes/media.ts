import { Hono } from "hono";
import type { AppEnv } from "../types";

// Sirve los archivos de R2. Las claves llevan un UUID y nunca se reescriben,
// así que se pueden cachear "para siempre".
export const mediaRoutes = new Hono<AppEnv>().get("/*", async (c) => {
  const clave = decodeURIComponent(c.req.path.replace(/^\/media\//, ""));
  if (!clave || clave.includes("..")) return c.notFound();

  const rango = c.req.header("Range");
  const objeto = await c.env.MEDIA.get(clave, {
    // Los videos se piden por partes (Range); Safari no los reproduce sin esto.
    range: rango ? c.req.raw.headers : undefined,
    onlyIf: c.req.raw.headers,
  });
  if (!objeto) return c.notFound();

  const headers = new Headers();
  objeto.writeHttpMetadata(headers);
  headers.set("ETag", objeto.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Accept-Ranges", "bytes");
  headers.set("X-Content-Type-Options", "nosniff");
  // Un archivo subido nunca debe poder ejecutar scripts en nuestro dominio.
  headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");

  // onlyIf no se cumplió (If-None-Match coincide): el navegador ya lo tiene.
  if (!("body" in objeto)) return new Response(null, { status: 304, headers });

  if (rango && objeto.range && "offset" in objeto.range) {
    const inicio = objeto.range.offset ?? 0;
    const largo = objeto.range.length ?? objeto.size - inicio;
    headers.set("Content-Range", `bytes ${inicio}-${inicio + largo - 1}/${objeto.size}`);
    headers.set("Content-Length", String(largo));
    return new Response(objeto.body, { status: 206, headers });
  }

  headers.set("Content-Length", String(objeto.size));
  return new Response(objeto.body, { headers });
});
