import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { loginSchema } from "@shared/schemas";
import { ErrorApi, leerJson, validar } from "../../lib/errores";
import { limitarPorIp } from "../../lib/limite";
import { verificarPassword } from "../../lib/password";
import { cerrarSesion, iniciarSesion, requiereSesion } from "../../middleware/auth";
import type { AppEnv } from "../../types";
import { adminConsultasRoutes } from "./consultas";
import { adminObrasRoutes } from "./obras";
import { adminPedidosRoutes } from "./pedidos";

export const adminRoutes = new Hono<AppEnv>()
  // Rechaza pedidos que modifican datos si vienen de otro sitio.
  .use(csrf())
  .post("/login", async (c) => {
    const { password } = validar(loginSchema, await leerJson(c.req));
    await limitarPorIp(c, "login", 10, 15);
    if (!c.env.ADMIN_PASSWORD_HASH) {
      throw new ErrorApi(500, { error: "Falta configurar ADMIN_PASSWORD_HASH." });
    }
    if (!(await verificarPassword(password, c.env.ADMIN_PASSWORD_HASH))) {
      throw new ErrorApi(401, { error: "La contraseña no es correcta." });
    }
    await iniciarSesion(c);
    return c.json({ ok: true });
  })
  .post("/logout", (c) => {
    cerrarSesion(c);
    return c.json({ ok: true });
  })
  .use(requiereSesion)
  .get("/me", (c) => c.json({ ok: true }))
  .route("/", adminObrasRoutes)
  .route("/", adminPedidosRoutes)
  .route("/", adminConsultasRoutes);
