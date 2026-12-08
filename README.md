# Guti · Arte y Objetos

Tienda web de Guti, artista de Mar del Plata que hace obras con materiales reciclados.
El sitio muestra las obras y el cliente arma un pedido que se registra en la base y **se cierra por
WhatsApp** (no hay pagos online). El artista administra obras, pedidos y consultas desde `/admin`.

El plan completo (requisitos, decisiones y hoja de ruta) está en [PLAN.md](PLAN.md) y lo que falta
hacer, en [PENDIENTES.md](PENDIENTES.md).

## Stack

| Parte          | Tecnología                                                          |
| -------------- | ------------------------------------------------------------------- |
| Frontend       | React 19 + Vite 8 + TypeScript + Tailwind CSS 4 + React Router 7    |
| API            | Hono sobre Cloudflare Workers (mismo proyecto que sirve el front)   |
| Base de datos  | Cloudflare D1 (SQLite) con Drizzle ORM                              |
| Fotos y videos | Cloudflare R2                                                       |
| Validación     | Zod, con los esquemas compartidos en `shared/`                      |
| Tests          | Vitest corriendo dentro del runtime de Workers (D1 y R2 en memoria) |

## Levantar el proyecto en local

Requisitos: **Node 22.18 o más nuevo** y **npm 10.9 o más nuevo** (`node -v`, `npm -v`).
No hace falta una cuenta de Cloudflare para trabajar en local: D1 y R2 se simulan en `.wrangler/`.

```bash
npm install
cp .dev.vars.example .dev.vars    # y completalo (ver abajo)
npm run setup:local               # crea las tablas y carga 6 obras de ejemplo
npm run dev                       # http://localhost:5173
```

Para completar `.dev.vars`:

```bash
npm run hash-password -- "una-contraseña-para-el-admin"   # → ADMIN_PASSWORD_HASH
node -e "console.log(crypto.randomBytes(32).toString('base64url'))"   # → SESSION_SECRET
```

Los valores van **entre comillas simples** (el hash tiene signos `$`). Con esa contraseña se entra a
`http://localhost:5173/admin`.

> Si `npm install` falla con `Cannot read properties of null (reading 'edgesOut')`, tu npm es viejo.
> Actualizalo (`npm install -g npm@11`, o `nodist npm 11` si usás Nodist) o corré `npx npm@11 install`.

## Scripts

| Comando                     | Qué hace                                                          |
| --------------------------- | ----------------------------------------------------------------- |
| `npm run dev`               | Servidor de desarrollo (front + API + D1/R2 locales)              |
| `npm run build`             | Typecheck + build de producción en `dist/`                        |
| `npm run preview`           | Build y lo sirve como en producción                               |
| `npm test`                  | Tests de la API                                                   |
| `npm run lint`              | ESLint                                                            |
| `npm run typecheck`         | TypeScript                                                        |
| `npm run format`            | Prettier                                                          |
| `npm run setup:local`       | Migraciones + datos de ejemplo en la base local                   |
| `npm run db:generate`       | Genera una migración nueva a partir de `db/schema.ts`             |
| `npm run db:migrate:local`  | Aplica las migraciones a la base local                            |
| `npm run db:migrate:remote` | Aplica las migraciones a la base de producción                    |
| `npm run db:seed`           | **Borra** obras, pedidos y consultas locales y carga los ejemplos |
| `npm run db:backup`         | Exporta la base de producción a `backups/` (una vez por mes)      |
| `npm run hash-password`     | Genera el hash de la contraseña del admin                         |
| `npm run cf-typegen`        | Regenera los tipos del Worker si cambia `wrangler.jsonc`          |

## Estructura

```
src/            React: páginas públicas, panel /admin, componentes y hooks
  content/      Textos fijos del sitio (bio, inicio): editar acá
worker/         API (Hono): rutas públicas, admin, medios de R2, Open Graph y sitemap
  test/         Tests de la API
shared/         Esquemas Zod, tipos y utilidades que usan el front y la API
db/             Esquema Drizzle, migraciones SQL y datos de ejemplo
scripts/        hash de contraseña, seed y backup
```

## Cómo funciona

- **Pedido:** el carrito vive en `localStorage`. Al enviarlo, `POST /api/pedidos` valida que las obras
  sigan disponibles, guarda el pedido y devuelve un link `wa.me` con el mensaje armado. Crear un pedido
  **no** reserva las obras: el artista cambia los estados desde `/admin`.
- **Fotos:** el navegador del admin las achica (1600 px y una miniatura de 640 px) y las pasa a WebP
  antes de subirlas a R2. Los videos (MP4, hasta 50 MB) se suben tal cual.
- **Open Graph:** el Worker intercepta `/obras/:slug` y completa título, descripción e imagen de la obra
  en el HTML, para que el link se vea bien al compartirlo por WhatsApp o Instagram.
- **Admin:** una sola contraseña. La sesión es un JWT en una cookie `HttpOnly` que dura 7 días.
- **Anti-spam:** campo trampa oculto y límite por IP guardado en D1 (5 pedidos o consultas cada 10
  minutos, 10 intentos de login cada 15).

## Cambios en la base de datos

1. Editá `db/schema.ts`.
2. `npm run db:generate` crea el SQL en `db/migrations/`. Revisalo y commitealo.
3. `npm run db:migrate:local` para probarlo. En producción: `npm run db:migrate:remote`.

## Flujo de trabajo

Una rama por tarea (`feat/...`, `fix/...`), Pull Request a `main` con el CI en verde
(formato, lint, typecheck, tests y build) y revisión del otro dev.

## Producción

Pendiente: el deploy a Cloudflare (`*.workers.dev`) se documenta en el próximo paso.
