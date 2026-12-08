// Hash de contraseñas con PBKDF2-SHA256 usando WebCrypto (disponible en Workers y en Node).
// Formato guardado: pbkdf2_sha256$<iteraciones>$<salt base64>$<hash base64>
// Este archivo no importa nada para poder usarse también desde scripts/hash-password.ts.

// Workers admite como máximo 100.000 iteraciones de PBKDF2.
const ITERACIONES = 100_000;
const BYTES_HASH = 32;

function aBase64(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario);
}

function deBase64(texto: string): Uint8Array<ArrayBuffer> {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function derivar(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iteraciones: number,
): Promise<Uint8Array> {
  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: iteraciones },
    clave,
    BYTES_HASH * 8,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivar(password, salt, ITERACIONES);
  return `pbkdf2_sha256$${ITERACIONES}$${aBase64(salt)}$${aBase64(hash)}`;
}

export async function verificarPassword(password: string, guardado: string): Promise<boolean> {
  const partes = guardado.split("$");
  if (partes.length !== 4 || partes[0] !== "pbkdf2_sha256") return false;
  const iteraciones = Number(partes[1]);
  if (!Number.isInteger(iteraciones) || iteraciones < 1 || iteraciones > ITERACIONES) return false;
  const esperado = deBase64(partes[3]);
  const obtenido = await derivar(password, deBase64(partes[2]), iteraciones);
  if (esperado.length !== obtenido.length) return false;
  // Comparación en tiempo constante.
  let diferencia = 0;
  for (let i = 0; i < esperado.length; i++) diferencia |= esperado[i] ^ obtenido[i];
  return diferencia === 0;
}
