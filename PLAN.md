# Plan de desarrollo — Tienda web de Guti · Arte y Objetos

> Documento de referencia para el desarrollo con Claude Code. Contiene requisitos, decisiones técnicas,
> arquitectura, modelo de datos, API, estructura del repo y hoja de ruta.
> **Claude Code: leé este documento completo antes de empezar y seguí la hoja de ruta (sección 12) en orden.**

---

## 1. Contexto del proyecto

- **Qué es:** página web personal de un artista que hace **obras de arte con materiales reciclados**
  ("Guti · Arte y Objetos"). Sirve para presentar al artista, mostrar sus obras y permitir que los
  clientes las **pidan**.
- **No es un marketplace:** hay un único artista/vendedor. Los visitantes no publican contenido.
- **Escala:** muy baja. El artista recién empieza a vender y su alcance es local
  (Mar del Plata, prefijo 223). El sitio debe ser liviano, simple y fácil de mantener.
- **Costo:** **$0**. El hosting, la base de datos, el almacenamiento y el mantenimiento tienen que ser gratuitos.
- **Cierre de la venta:** **por WhatsApp.** El sitio no cobra. El cliente arma su pedido en la web,
  el pedido se registra en la base de datos y el cliente pasa a WhatsApp con un mensaje ya escrito.
  La venta se concreta en esa conversación. **No hay pasarela de pagos (ni Mercado Pago ni otra).**
- **Equipo:** dos desarrolladores que trabajan sobre un repositorio de GitHub.
- **Cuenta de GitHub:** la personal asociada a `frankmalaguti@gmail.com`. Es un proyecto personal:
  **no usar nada relacionado con Advenio** (ni organización, ni repos, ni credenciales, ni contenido).

### Datos del artista

| Dato                           | Valor                                                                       |
| ------------------------------ | --------------------------------------------------------------------------- |
| Nombre / marca                 | Guti · Arte y Objetos                                                       |
| Instagram                      | https://www.instagram.com/guti.arteyobjetos/ (usuario `@guti.arteyobjetos`) |
| WhatsApp (número para pedidos) | `5492236031432` → `https://wa.me/5492236031432`                             |
| Catálogo de WhatsApp           | `https://wa.me/c/5492236031432`                                             |

> **Contenido real pendiente:** Instagram y el catálogo de WhatsApp no se pueden leer de forma automática.
> Las fotos, videos, textos de las obras y la bio del artista hay que cargarlos a mano
> (idealmente pidiéndole los archivos originales en alta calidad al artista).
> Mientras tanto, usar **datos de ejemplo (seed)** con imágenes de relleno.

---

## 2. Decisiones técnicas (resumen)

| Capa              | Elección                                                                                     | Motivo                                                       |
| ----------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Frontend          | **React + Vite + TypeScript**                                                                | Preferencia del equipo; liviano y rápido                     |
| Estilos           | **Tailwind CSS**                                                                             | Iteración rápida y consistente entre dos personas            |
| Ruteo             | **React Router**                                                                             | SPA con rutas públicas y `/admin`                            |
| Backend / API     | **Hono** sobre **Cloudflare Workers**                                                        | Gratis, sin servidor que mantener, mismo deploy que el front |
| Base de datos     | **Cloudflare D1** (SQLite)                                                                   | Gratis; los límites sobran para esta escala                  |
| ORM / migraciones | **Drizzle ORM** + migraciones SQL versionadas                                                | Tipado y migraciones en el repo                              |
| Validación        | **Zod** (esquemas en `shared/`, usados por el front y el back)                               | Contrato único entre front y API                             |
| Imágenes / videos | **Cloudflare R2**                                                                            | 10 GB gratis por mes y sin costo de salida (egress)          |
| Hosting           | **Cloudflare Workers con static assets** (un solo proyecto sirve el build de React + `/api`) | Gratis y con uso comercial permitido; un deploy y sin CORS   |
| Dev local         | `wrangler dev` + `@cloudflare/vite-plugin`                                                   | Simulan D1 y R2 en local                                     |
| CI/CD             | Deploy automático desde `main` + GitHub Actions (lint, typecheck, build)                     | Flujo por Pull Request                                       |

### Alternativas descartadas (no reconsiderar sin motivo)

- **Vercel:** su plan gratuito (Hobby) **prohíbe el uso comercial**, y una tienda lo es.
- **Supabase:** su plan gratuito **pausa el proyecto tras ~7 días de poca actividad**. Con pocas visitas, la tienda podría quedar caída.
- **Mercado Pago / pasarela de pagos:** fuera de alcance. La venta se cierra por WhatsApp.
- **CMS externo:** se reemplaza por un panel `/admin` propio y simple.

### Límites relevantes del plan gratuito (verificados en dic-2026)

- **D1:** 5 M filas leídas/día, 100 k filas escritas/día, 5 GB en total y 500 MB por base. Si se superan los límites diarios, **las consultas fallan** hasta las 00:00 UTC, así que hay que usar índices y evitar recorrer tablas completas. _Time Travel_ (restauración) de 7 días.
- **R2:** 10 GB por mes, 1 M operaciones de clase A y 10 M de clase B por mes; servir archivos es gratis.
- **Workers:** 100 k requests/día en el plan gratuito; los assets estáticos no consumen esa cuota.

---

## 3. Arquitectura

```
Navegador (React SPA)
   │
   ├── assets estáticos (HTML/JS/CSS) ─────────────► Cloudflare Worker (static assets)
   │
   └── /api/*  ───────────────────────────────────► Cloudflare Worker (Hono)
                                                        ├──► D1 (SQLite): obras, pedidos, consultas
                                                        └──► R2: fotos/videos de obras
                                                               (servidos vía /media/* o bucket público)

Flujo de pedido:
  Carrito ──POST /api/pedidos──► se guarda en D1 (estado "nuevo")
          ◄── devuelve URL wa.me con el mensaje armado ── se abre WhatsApp del cliente
  El artista cierra la venta por WhatsApp y actualiza el estado del pedido/obra desde /admin.
```

---

## 4. Funcionalidades

### Sitio público

1. **Inicio:** hero con el artista y su propuesta (arte con materiales reciclados), obras destacadas y CTA a la galería.
2. **Galería de obras:** grilla con filtros simples (disponibles / vendidas, y categoría si hace falta). Las obras vendidas pueden seguir visibles con la etiqueta "Vendida" (sirven de portfolio).
3. **Detalle de obra:** galería de fotos y video, título, descripción, materiales reciclados usados, medidas, año, precio, estado, y botones "Agregar al pedido" y "Consultar por WhatsApp" (consulta directa sobre esa obra).
4. **Pedido (carrito):** lista de obras elegidas, con el carrito guardado en `localStorage`. El formulario pide nombre (obligatorio), teléfono (obligatorio), email (opcional) y mensaje (opcional). Al enviarlo, se llama a `POST /api/pedidos` y se abre WhatsApp con el mensaje.
5. **Sobre el artista:** bio, proceso y filosofía del reciclaje, fotos del taller.
6. **Contacto:** formulario (se guarda en `consultas`) y links a WhatsApp, al catálogo e Instagram.
7. **Footer:** Instagram, WhatsApp y catálogo.

### Panel `/admin` (solo el artista)

1. Login con contraseña.
2. **Obras:** crear, editar y borrar; subir y reordenar fotos y videos (a R2); cambiar el estado (disponible / reservada / vendida); marcar como destacada.
3. **Pedidos:** listado (los más recientes primero), detalle y cambio de estado (nuevo → contactado → concretado / cancelado). Al marcar un pedido como **concretado**, se ofrece marcar sus obras como **vendidas**.
4. **Consultas:** listado y marcar como leída.

---

## 5. Modelo de datos (D1)

```sql
-- Obras (cada obra es ÚNICA: no hay stock, solo estado)
CREATE TABLE obras (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  titulo        TEXT NOT NULL,
  descripcion   TEXT,
  materiales    TEXT,            -- materiales reciclados usados
  medidas       TEXT,            -- ej. "40 x 30 x 10 cm"
  anio          INTEGER,
  categoria     TEXT,            -- opcional (ej. "lámpara", "escultura", "cuadro")
  precio        INTEGER,         -- en ARS, sin decimales; NULL = "consultar precio"
  estado        TEXT NOT NULL DEFAULT 'disponible'
                CHECK (estado IN ('disponible','reservada','vendida','oculta')),
  destacada     INTEGER NOT NULL DEFAULT 0,
  orden         INTEGER NOT NULL DEFAULT 0,
  creado_en     TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_obras_estado ON obras(estado);
CREATE INDEX idx_obras_destacada ON obras(destacada);

-- Fotos / videos de cada obra (archivos en R2)
CREATE TABLE obra_medios (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id   INTEGER NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  r2_key    TEXT NOT NULL,
  tipo      TEXT NOT NULL CHECK (tipo IN ('imagen','video')),
  alt       TEXT,
  orden     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_medios_obra ON obra_medios(obra_id);

-- Pedidos (registro de intención de compra; la venta se cierra por WhatsApp)
CREATE TABLE pedidos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT NOT NULL,
  telefono   TEXT NOT NULL,
  email      TEXT,
  mensaje    TEXT,
  total      INTEGER,            -- suma de precios conocidos al momento del pedido
  estado     TEXT NOT NULL DEFAULT 'nuevo'
             CHECK (estado IN ('nuevo','contactado','concretado','cancelado')),
  creado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_pedidos_estado ON pedidos(estado);

CREATE TABLE pedido_items (
  pedido_id  INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  obra_id    INTEGER NOT NULL REFERENCES obras(id),
  titulo     TEXT NOT NULL,      -- snapshot del título
  precio     INTEGER,            -- snapshot del precio
  PRIMARY KEY (pedido_id, obra_id)
);

-- Mensajes del formulario de contacto
CREATE TABLE consultas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre     TEXT NOT NULL,
  contacto   TEXT NOT NULL,      -- teléfono o email
  mensaje    TEXT NOT NULL,
  leida      INTEGER NOT NULL DEFAULT 0,
  creado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**Reglas de negocio**

- Solo se pueden agregar al pedido las obras con estado `disponible`; la API lo valida.
- Crear un pedido **no** cambia automáticamente el estado de las obras. El artista decide desde `/admin` (por ejemplo, pasarla a `reservada` mientras conversa con el cliente). Así no hace falta un cron para liberar reservas.
- Las obras `oculta` no aparecen en la API pública.

---

## 6. API (Hono, prefijo `/api`)

### Pública

| Método | Ruta               | Descripción                                                                                                                                                                                  |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/obras`       | Lista las obras visibles. Query: `estado`, `destacada`, `categoria`. Incluye la primera imagen.                                                                                              |
| GET    | `/api/obras/:slug` | Detalle con todos los medios.                                                                                                                                                                |
| POST   | `/api/pedidos`     | Body: `{ nombre, telefono, email?, mensaje?, obraIds: number[] }`. Valida con Zod y verifica que las obras estén disponibles. Guarda el pedido y sus items y responde `{ id, whatsappUrl }`. |
| POST   | `/api/consultas`   | Body: `{ nombre, contacto, mensaje }`.                                                                                                                                                       |
| GET    | `/media/*`         | Sirve los archivos de R2, con `Cache-Control` largo. Alternativa: un bucket público con dominio.                                                                                             |

**Mensaje de WhatsApp** (se arma en el backend y se codifica con `encodeURIComponent`):

```
Hola Guti! Soy {nombre}. Hice el pedido #{id} desde la web:
• {titulo obra 1} — ${precio}
• {titulo obra 2} — ${precio}
Total: ${total}
{mensaje opcional}
```

URL: `https://wa.me/5492236031432?text={mensaje codificado}`. El número va en una variable de entorno (`WHATSAPP_NUMBER`), no fijo en el código.

### Admin (requiere sesión)

| Método     | Ruta                                | Descripción                                                   |
| ---------- | ----------------------------------- | ------------------------------------------------------------- |
| POST       | `/api/admin/login`                  | `{ password }` → cookie de sesión                             |
| POST       | `/api/admin/logout`                 | Borra la cookie                                               |
| GET        | `/api/admin/me`                     | Verifica la sesión                                            |
| GET/POST   | `/api/admin/obras`                  | Lista todas las obras (incluidas las ocultas) / crea una      |
| PUT/DELETE | `/api/admin/obras/:id`              | Edita / borra (y borra sus medios en R2)                      |
| POST       | `/api/admin/obras/:id/medios`       | Sube un archivo (multipart) a R2 y lo registra                |
| PUT        | `/api/admin/obras/:id/medios/orden` | Reordena los medios                                           |
| DELETE     | `/api/admin/medios/:id`             | Borra un medio (de R2 y de D1)                                |
| GET        | `/api/admin/pedidos`                | Lista los pedidos, con filtro por estado                      |
| PATCH      | `/api/admin/pedidos/:id`            | Cambia el estado; opcionalmente marca sus obras como vendidas |
| GET        | `/api/admin/consultas`              | Lista las consultas                                           |
| PATCH      | `/api/admin/consultas/:id`          | Marca como leída                                              |

---

## 7. Autenticación del admin (rudimentaria)

- Un único usuario administrador; no hace falta una tabla de usuarios.
- Secret `ADMIN_PASSWORD_HASH` (hash con PBKDF2 vía WebCrypto, disponible en Workers) y secret `SESSION_SECRET`.
- El login compara el hash y emite un **JWT firmado (HS256)** en una cookie `HttpOnly; Secure; SameSite=Strict`, con vencimiento a 7 días.
- Un middleware de Hono protege `/api/admin/*`.
- Incluir un script (`scripts/hash-password.ts`) para generar el hash a partir de una contraseña.

---

## 8. Seguridad y cuidados mínimos

- Validar **todo** input con Zod, tanto en el front como en el back.
- Anti-spam en `POST /api/pedidos` y `/api/consultas`: un campo _honeypot_ oculto y un límite simple por IP. Por ejemplo, contar en D1 los requests de los últimos minutos, o usar el binding de rate limiting de Workers si está disponible.
- Uploads: aceptar solo `image/jpeg|png|webp` y `video/mp4`, con un tamaño máximo (por ejemplo, 10 MB para imágenes y 50 MB para videos). Generar el `r2_key` con un UUID; nunca usar el nombre del archivo del usuario.
- Los secretos se cargan solo con `wrangler secret put` y en `.dev.vars` local, que va en `.gitignore`.
- **Backups:** D1 ofrece _Time Travel_ de 7 días. Además, script `npm run db:backup` (`wrangler d1 export`), para correr a mano una vez por mes.

---

## 9. Estructura del repositorio

```
/
├─ src/                      # React
│  ├─ pages/                 # Home, Obras, ObraDetalle, Pedido, Sobre, Contacto
│  ├─ pages/admin/           # Login, ObrasAdmin, ObraForm, PedidosAdmin, ConsultasAdmin
│  ├─ components/
│  ├─ hooks/                 # useCarrito (localStorage), useObras, etc.
│  ├─ lib/api.ts             # cliente fetch tipado
│  └─ main.tsx
├─ worker/
│  ├─ index.ts               # app Hono + static assets
│  ├─ routes/                # obras.ts, pedidos.ts, consultas.ts, admin/*.ts, media.ts
│  ├─ middleware/auth.ts
│  └─ lib/whatsapp.ts        # armado del mensaje y la URL
├─ shared/                   # esquemas Zod y tipos compartidos
├─ db/
│  ├─ schema.ts              # Drizzle
│  ├─ migrations/            # SQL versionado
│  └─ seed.sql               # obras de ejemplo
├─ scripts/hash-password.ts
├─ public/                   # favicon, og-image
├─ wrangler.jsonc            # bindings: DB (D1), MEDIA (R2), vars
├─ .dev.vars.example
├─ .github/workflows/ci.yml  # lint + typecheck + build en cada PR
└─ README.md                 # cómo levantar el proyecto en local y hacer deploy
```

**Variables y bindings (`wrangler.jsonc`)**

- `DB` → D1 `guti-db`
- `MEDIA` → R2 `guti-media`
- vars: `WHATSAPP_NUMBER=5492236031432`, `INSTAGRAM_URL`, `CATALOGO_URL`
- secrets: `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`

---

## 10. Diseño y contenido

- **Estética:** que transmita reciclaje y lo artesanal sin parecer "eco genérico". Fotos grandes, mucho aire, una paleta tomada de los materiales de las obras y tipografía con carácter para los títulos. Mobile-first: la mayoría del tráfico va a llegar desde Instagram en el celular.
- **Idioma:** español (Argentina). Precios en ARS con formato `$ 25.000`.
- **SEO y redes:** `<title>` y meta description por página, Open Graph (imagen de la obra) para que los links se vean bien en WhatsApp e Instagram, y `sitemap.xml` y `robots.txt`.
- **Imágenes:** servir en WebP con `loading="lazy"`, `width`/`height` declarados y varias resoluciones si es posible.
- **Accesibilidad:** `alt` en todas las imágenes, buen contraste y navegación con teclado.
- **Analítica:** Cloudflare Web Analytics (gratis y sin cookies).

---

## 11. Flujo de trabajo en GitHub

- El repo se crea en la cuenta personal (`frankmalaguti@gmail.com`) y el compañero se suma como colaborador.
- `main` está protegida: los cambios entran solo por Pull Request, con el CI en verde y la revisión del otro.
- Una rama por tarea (`feat/galeria`, `feat/admin-obras`, `fix/...`), con commits pequeños y descriptivos.
- Backlog en GitHub Issues o Projects, con un issue por cada ítem de la hoja de ruta.
- División sugerida: **Dev A** se encarga del frontend público (secciones 4 y 10) y **Dev B** de la API, la base de datos y el panel admin (secciones 5 a 8). `shared/` es el contrato entre ambos.
- El deploy es automático al hacer merge a `main`, conectando el repo a Cloudflare (Workers Builds) o con GitHub Actions + `wrangler deploy`.

---

## 12. Hoja de ruta (en orden)

1. **Setup**
   - Proyecto Vite + React + TS + Tailwind con `@cloudflare/vite-plugin`, y el Worker con Hono.
   - ESLint + Prettier, `tsconfig` con paths para `shared/`.
   - `wrangler.jsonc` con D1 y R2; `.dev.vars.example`; README con los pasos para levantarlo en local.
   - CI en GitHub Actions (lint, typecheck, build).
2. **Base de datos**
   - Esquema Drizzle, primera migración y `seed.sql` con unas 6 obras de ejemplo.
   - Scripts: `db:migrate:local`, `db:migrate:remote`, `db:seed`, `db:backup`.
3. **API pública**: `GET /api/obras`, `GET /api/obras/:slug`, `GET /media/*`, con tests básicos (Vitest).
4. **Sitio público**: layout, Inicio, Galería, Detalle, Sobre el artista y Contacto, consumiendo la API.
5. **Pedido**: carrito en `localStorage`, `POST /api/pedidos`, armado del mensaje y redirección a WhatsApp; formulario de contacto con `POST /api/consultas`.
6. **Panel admin**: autenticación, CRUD de obras, subida de medios a R2, gestión de pedidos y consultas.
7. **Pulido**: SEO y Open Graph, sitemap, accesibilidad, rendimiento de imágenes, página 404, estados de carga y error.
8. **Contenido real y lanzamiento**: cargar las obras reales desde `/admin` y la bio del artista, deploy a producción (`*.workers.dev`), Web Analytics y el link en la bio de Instagram.

**Fuera de alcance:** pasarela de pagos, cuentas de clientes, multi-vendedor, envíos calculados e internacionalización.

**Opcional a futuro (solo si hace falta):** dominio propio (es el único gasto, anual), un aviso por email al artista cuando entra un pedido (con un proveedor de email que tenga plan gratuito) y categorías administrables.

---

## 13. Criterios de "terminado"

- El sitio está en producción en Cloudflare y el costo mensual es $0.
- Un visitante puede ver las obras, armar un pedido y terminar en WhatsApp con el mensaje armado; el pedido queda registrado.
- El artista puede entrar a `/admin`, cargar y editar obras con fotos, y ver y gestionar pedidos y consultas, sin tocar código.
- El README permite a cualquiera de los dos devs levantar el proyecto en local en menos de 10 minutos.
