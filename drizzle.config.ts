import { defineConfig } from "drizzle-kit";

// Solo se usa para generar migraciones (`npm run db:generate`).
// Las migraciones se aplican con wrangler (`npm run db:migrate:local` / `db:migrate:remote`).
export default defineConfig({
  dialect: "sqlite",
  schema: "./db/schema.ts",
  out: "./db/migrations",
});
