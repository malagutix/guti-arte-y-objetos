import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { SiteConfig } from "@shared/tipos";
import * as schema from "../db/schema";
import { ErrorApi } from "./lib/errores";
import { adminRoutes } from "./routes/admin";
import { consultasRoutes } from "./routes/consultas";
import { mediaRoutes } from "./routes/media";
import { obrasRoutes } from "./routes/obras";
import { pedidosRoutes } from "./routes/pedidos";
import { seoRoutes } from "./routes/seo";
import type { AppEnv } from "./types";

const api = new Hono<AppEnv>()
  .get("/config", (c) => {
    const config: SiteConfig = {
      whatsappNumber: c.env.WHATSAPP_NUMBER,
      instagramUrl: c.env.INSTAGRAM_URL,
      catalogoUrl: c.env.CATALOGO_URL,
      turnstileSiteKey: c.env.TURNSTILE_SITE_KEY ?? "",
    };
    return c.json(config);
  })
  .route("/obras", obrasRoutes)
  .route("/pedidos", pedidosRoutes)
  .route("/consultas", consultasRoutes)
  .route("/admin", adminRoutes)
  .all("*", () => {
    throw new ErrorApi(404, { error: "Ruta inexistente." });
  });

const app = new Hono<AppEnv>()
  .use(async (c, next) => {
    const url = new URL(c.req.url);
    if (url.hostname === "www.gutiarteyobjetos.com") {
      url.hostname = "gutiarteyobjetos.com";
      return c.redirect(url.toString(), 301);
    }
    await next();
  })
  .use(async (c, next) => {
    c.set("db", drizzle(c.env.DB, { schema }));
    await next();
  })
  .use(async (c, next) => {
    await next();
    const respuesta = c.res;
    const headers = new Headers(respuesta.headers);
    headers.set(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "frame-src 'self' https://challenges.cloudflare.com",
        "script-src 'self' https://challenges.cloudflare.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "connect-src 'self' https://challenges.cloudflare.com",
        "form-action 'self'",
      ].join("; "),
    );
    headers.set("Cross-Origin-Opener-Policy", "same-origin");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (new URL(c.req.url).protocol === "https:") {
      headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    c.res = new Response(respuesta.body, {
      status: respuesta.status,
      statusText: respuesta.statusText,
      headers,
    });
  })
  .route("/api", api)
  .route("/media", mediaRoutes)
  .route("/", seoRoutes)
  // Cualquier otra ruta que llegue al Worker la resuelven los assets estáticos (la SPA).
  .all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

app.onError((err, c) => {
  if (err instanceof ErrorApi) return c.json(err.body, err.status);
  if (err instanceof HTTPException) {
    // Por ejemplo, el middleware csrf de Hono (403).
    return c.json(
      { error: err.status === 403 ? "Solicitud no permitida." : err.message },
      err.status,
    );
  }
  console.error(err);
  return c.json({ error: "Ocurrió un error inesperado. Probá de nuevo en un rato." }, 500);
});

export default app;
