// Carga las obras de ejemplo (db/seed.sql) y sus imágenes (db/seed-media) en la D1 y la R2 LOCALES.
// Uso: npm run db:seed
// Con --remote las carga en producción. ¡Ojo! El seed borra todas las obras, pedidos y consultas.
import { execSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const remoto = process.argv.includes("--remote");
const destino = remoto ? "--remote" : "--local";
const dirMedios = join(import.meta.dirname, "..", "db", "seed-media");

if (remoto && !process.argv.includes("--si-borrar-todo")) {
  console.error(
    "El seed borra TODAS las obras, pedidos y consultas de producción.\n" +
      "Si de verdad querés hacerlo: npm run db:seed -- --remote --si-borrar-todo",
  );
  process.exit(1);
}

function correr(comando: string) {
  console.log(`> ${comando}`);
  execSync(comando, { stdio: "inherit" });
}

correr(`npx wrangler d1 execute guti-db ${destino} --file db/seed.sql --yes`);

for (const archivo of readdirSync(dirMedios)) {
  if (!archivo.endsWith(".svg")) continue;
  correr(
    `npx wrangler r2 object put "guti-media/seed/${archivo}" ${destino} ` +
      `--file "${join(dirMedios, archivo)}" --content-type image/svg+xml`,
  );
}

console.log("\nListo: se cargaron las obras de ejemplo.");
