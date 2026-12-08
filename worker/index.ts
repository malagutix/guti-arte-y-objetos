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
    c.set("db", drizzle(c.env.DB, { schema }));
    await next();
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
