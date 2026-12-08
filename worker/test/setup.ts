import { applyD1Migrations, env } from "cloudflare:test";

// Cada archivo de test arranca con la base vacía y las migraciones aplicadas.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
