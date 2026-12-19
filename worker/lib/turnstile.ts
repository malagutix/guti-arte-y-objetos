import type { Context } from "hono";
import type { AppEnv } from "../types";
import { ErrorApi } from "./errores";

export async function verificarTurnstile(
  c: Context<AppEnv>,
  token: string | null | undefined,
): Promise<void> {
  const secreto = c.env.TURNSTILE_SECRET_KEY;
  if (!secreto) {
    const hostname = new URL(c.req.url).hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1") return;
    throw new ErrorApi(500, { error: "Falta configurar la protección Turnstile." });
  }
  if (!token) throw new ErrorApi(400, { error: "Completá la verificación de seguridad." });

  let respuesta: Response;
  try {
    respuesta = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: secreto,
        response: token,
        remoteip: c.req.header("CF-Connecting-IP") ?? "",
      }),
    });
  } catch {
    throw new ErrorApi(503, { error: "No se pudo validar la protección de seguridad." });
  }

  const resultado = (await respuesta.json()) as { success?: boolean };
  if (!respuesta.ok || !resultado.success) {
    throw new ErrorApi(400, { error: "La verificación de seguridad venció. Probá de nuevo." });
  }
}
