// Exporta la base de PRODUCCIÓN a backups/guti-db-AAAA-MM-DD.sql (correrlo a mano una vez por mes).
// Uso: npm run db:backup        (con --local exporta la base local)
// La carpeta backups/ no se sube a git: tiene datos de clientes. Guardá el archivo en un lugar seguro.
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const destino = process.argv.includes("--local") ? "--local" : "--remote";
const fecha = new Date().toISOString().slice(0, 10);
const archivo = `backups/guti-db-${fecha}${destino === "--local" ? "-local" : ""}.sql`;

mkdirSync("backups", { recursive: true });
execSync(`npx wrangler d1 export guti-db ${destino} --output ${archivo}`, { stdio: "inherit" });
console.log(`\nBackup guardado en ${archivo}`);
