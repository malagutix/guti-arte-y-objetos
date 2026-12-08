// Genera el hash para el secret ADMIN_PASSWORD_HASH.
// Uso: npm run hash-password -- "mi-contraseña"
import { hashPassword } from "../worker/lib/password.ts";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Uso: npm run hash-password -- "contraseña de al menos 8 caracteres"');
  process.exit(1);
}

console.log(await hashPassword(password));
