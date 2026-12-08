import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { sign, verify } from "hono/jwt";
import { ErrorApi } from "../lib/errores";
import type { AppEnv } from "../types";

const COOKIE = "guti_sesion";
const DURACION_SEGUNDOS = 7 * 24 * 60 * 60; // 7 días

function secreto(c: Context<AppEnv>): string {
  const s = c.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    // Mejor fallar que firmar sesiones con un secreto débil o vacío.
    throw new ErrorApi(500, { error: "Falta configurar SESSION_SECRET (mínimo 32 caracteres)." });
  }
  return s;
}

export async function iniciarSesion(c: Context<AppEnv>): Promise<void> {
  const ahora = Math.floor(Date.now() / 1000);
  const token = await sign(
    { sub: "admin", iat: ahora, exp: ahora + DURACION_SEGUNDOS },
    secreto(c),
    "HS256",
  );
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
}

export function cerrarSesion(c: Context<AppEnv>): void {
  deleteCookie(c, COOKIE, { path: "/", secure: true });
}

/** Protege /api/admin/*: exige una cookie de sesión con un JWT válido. */
export const requiereSesion: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = getCookie(c, COOKIE);
  if (!token) throw new ErrorApi(401, { error: "Tenés que iniciar sesión." });
  try {
    const payload = await verify(token, secreto(c), "HS256");
    if (payload.sub !== "admin") throw new Error("sub inválido");
  } catch (e) {
    if (e instanceof ErrorApi) throw e;
    throw new ErrorApi(401, { error: "La sesión venció. Iniciá sesión de nuevo." });
  }
  await next();
};
