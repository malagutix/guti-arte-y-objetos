# Pendientes

Estado al 8 de diciembre de 2026: la primera versión funciona **en local** (pasos 1 a 7 de la hoja de
ruta de [PLAN.md](PLAN.md)). Este archivo junta lo que falta, con el porqué de cada punto, para poder
retomarlo más adelante. Cuando algo se termine, borralo de acá.

Prioridad: 🔴 bloquea el lanzamiento · 🟡 conviene antes de lanzar · 🟢 mejora para más adelante.

---

## 1. Antes de seguir trabajando

### 🔴 Actualizar npm en cada máquina

El npm 10.2.3 que viene con Nodist falla al instalar dependencias con
`Cannot read properties of null (reading 'edgesOut')`. Es un bug de esa versión de npm, no del
proyecto. La instalación inicial se hizo con `npx npm@11 install`.

- Qué hacer: `nodist npm 11` (o `npm install -g npm@11`) y verificar con `npm -v`.
- El compañero tiene que hacer lo mismo. Con npm 11, el `package.json` ya autoriza los scripts de
  instalación que necesitan `workerd` y `esbuild` (campo `allowScripts`).

### 🔴 Hacer el primer commit

Todo el código está sin commitear en `main`. Como `main` va a quedar protegida (sección 11 del plan),
conviene subir esta base y desde ahí trabajar con ramas y Pull Requests.

- Revisar que `.dev.vars` **no** aparezca en `git status` (está en `.gitignore`: tiene la contraseña
  local del admin).

### 🟡 Configurar GitHub

- Sumar al compañero como colaborador del repo `malagutix/guti-arte-y-objetos`.
- Proteger `main`: exigir Pull Request, revisión y el check **CI** en verde
  (`.github/workflows/ci.yml` corre formato, lint, typecheck, tests y build).
- Cargar los puntos de este archivo como issues, si se prefiere llevar el backlog ahí.

---

## 2. Deploy a producción (paso 8 de la hoja de ruta)

### 🔴 Cuenta de Cloudflare y recursos

Hace falta una cuenta de Cloudflare (gratis), creada con el mail personal y sin nada de Advenio. Pasos:

1. `npx wrangler login`
2. `npx wrangler d1 create guti-db` → copiar el `database_id` que devuelve y reemplazar el valor
   `00000000-0000-0000-0000-000000000000` en `wrangler.jsonc`. Hoy es un valor de relleno que solo
   sirve en local.
3. `npx wrangler r2 bucket create guti-media`. R2 pide habilitarse en el panel y puede pedir una
   tarjeta aunque el plan gratuito no cobre: revisarlo antes.
4. `npm run db:migrate:remote` para crear las tablas.

### 🔴 Secrets de producción

Generar una contraseña **nueva** para el admin (no usar la de local, `guti-local-2026`) y cargar:

```bash
npm run hash-password -- "contraseña-de-produccion"
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put SESSION_SECRET   # texto aleatorio de 32+ caracteres
```

Si falta alguno, el login responde con un error 500 que explica cuál falta (a propósito, para no firmar
sesiones con un secreto vacío).

### 🔴 Deploy automático desde `main`

El plan pide deploy automático al hacer merge. Hay dos caminos:

- **Workers Builds** (conectar el repo desde el panel de Cloudflare): no requiere guardar tokens en
  GitHub. Comando de build: `npm run build`; comando de deploy: `npx wrangler deploy`.
- **GitHub Actions** + `wrangler deploy`: requiere un token de API de Cloudflare como secret del repo.

Recomendado: Workers Builds, por simpleza.

Nota: el build copia `.dev.vars` dentro de `dist/` (lo hace el plugin de Vite para `vite preview`).
`dist/` no se sube a git, pero en el primer deploy conviene confirmar que esos valores no terminan en
producción: los secrets reales tienen que salir de `wrangler secret put`.

### 🟡 Verificar en producción

- Que la vista previa de un link de obra se vea bien en **WhatsApp** e **Instagram**. Las fotos se
  guardan en WebP y hay que confirmar que WhatsApp lo muestra en la vista previa. Si no, generar
  además una versión JPEG para `og:image` al subir la foto (en `src/lib/imagenes.ts`).
  Para probar: <https://developers.facebook.com/tools/debug/>.
- Que `robots.txt` y `sitemap.xml` usen el dominio real (los genera el Worker con el dominio del
  request).
- Activar **Cloudflare Web Analytics** (gratis y sin cookies) y agregar su script en `index.html`.

### 🟡 Imagen para compartir el inicio

`index.html` no tiene `og:image`, así que el link a la página principal se comparte sin imagen. Hay que
sumar una foto real (JPG o PNG de 1200 × 630) en `public/` y referenciarla con URL absoluta. Las
páginas de cada obra ya usan la foto de la obra.

---

## 3. Contenido real

### 🔴 Cargar las obras reales

Las 6 obras de ejemplo (y sus imágenes que dicen "Imagen de ejemplo") son de relleno. Las obras reales
se cargan desde `/admin` en producción. Conviene pedirle al artista los archivos originales en alta
calidad: Instagram y el catálogo de WhatsApp no se pueden leer de forma automática.

**No** correr `npm run db:seed -- --remote` en producción salvo para una demo: borra todas las obras,
pedidos y consultas (por eso pide la confirmación `--si-borrar-todo`).

### 🔴 Textos del artista

Los textos de inicio, "Sobre Guti" y "Cómo pedir" están en `src/content/sitio.ts`. Son provisorios,
escritos para que el sitio se vea completo: hay que reemplazarlos por la bio y las palabras reales del
artista. Revisar también la frase "acordamos el pago y la entrega o el retiro en Mar del Plata", que
tiene que coincidir con cómo trabaja él.

### 🔴 Fotos del taller

`public/img/taller-1.svg` y `taller-2.svg` son ilustraciones de relleno que dicen
"Foto del taller · pendiente". Reemplazarlas por fotos reales (en JPG o WebP, de unos 1200 × 1500 px) y
actualizar las rutas en `src/pages/Home.tsx` y `src/pages/Sobre.tsx`.

### 🟡 Link en la bio de Instagram

Último paso del plan: poner la URL del sitio en la bio de `@guti.arteyobjetos`.

---

## 4. Probar a mano

### 🟡 Flujo de pedido completo en un celular real

Se probó todo salvo el último clic de "Enviar pedido" desde el navegador, para no abrir WhatsApp de
verdad durante las pruebas (el endpoint sí está probado). Falta comprobar en un teléfono que:

- se abre la app de WhatsApp con el mensaje armado y el número correcto;
- al volver al navegador se ve la pantalla de "¡Listo!" o, al menos, el carrito vacío.

En local: `npx vite --host` y abrir la IP de la compu desde el celular, en la misma red Wi-Fi.

### 🟡 Subir fotos desde el celular del artista

Probar la carga de una obra desde `/admin` con el teléfono que va a usar Guti, en especial fotos de
iPhone (HEIC). El navegador las convierte a WebP antes de subirlas. Si alguna falla, se muestra un
mensaje que sugiere usar JPG. Probar también un video MP4 (máximo 50 MB).

### 🟢 Revisar la restauración del scroll

Al recargar una página a veces queda scrolleada donde estaba otra, porque `<ScrollRestoration />`
(en `src/components/Layout.tsx`) usa por defecto la misma clave para todas las cargas completas. Si
molesta, pasarle `getKey={(location) => location.pathname}`.

---

## 5. Mejoras de producto

### 🟢 Aviso al artista cuando entra un pedido o una consulta

Hoy el artista se entera por el mensaje de WhatsApp que manda el cliente. Si el cliente arma el pedido
pero no aprieta "Enviar" en WhatsApp, el pedido queda solo en `/admin`. Lo mismo pasa con las consultas
del formulario de contacto, que no avisan por ningún lado. Opción (opcional en el plan): mandar un
email con un proveedor que tenga plan gratuito.

### 🟢 Foco en el primer campo con error

En los formularios de pedido y contacto, al enviar con errores se marcan los campos, pero el foco no
salta al primero. Mejora la accesibilidad y la experiencia en el celular (el error puede quedar fuera de
pantalla).

### 🟢 Dominio propio

Es el único gasto posible (anual). Hasta entonces se usa `*.workers.dev`.

### 🟢 Categorías administrables

Hoy la categoría es texto libre, con sugerencias de las ya usadas. Alcanza mientras sean pocas.

### 🟢 Portada (poster) para los videos

Los videos se muestran sin imagen de portada hasta que se reproducen. Se podría generar un fotograma
al subirlos.

---

## 6. Técnico

### 🟡 Peso del JavaScript público

El bundle principal pesa unos 140 KB gzip (React + React Router + Zod). Es aceptable, pero el sitio
se abre desde Instagram en el celular. Opciones si hace falta: cargar Zod solo en las páginas con
formulario, o usar `zod/mini`.

### 🟢 Archivos huérfanos en R2

Si una subida guarda el archivo en R2 pero después falla el registro en D1, el archivo queda en R2 sin
referencia. Es raro y casi no ocupa espacio. A futuro: borrar el archivo si falla el insert, o un script
que compare R2 con la tabla `obra_medios`.

### 🟢 Actualizaciones de dependencias pendientes

Se fijaron versiones estables a propósito, porque hay versiones mayores que salieron días antes del
inicio del proyecto:

- **Hono 5** (salió el 7/12/2026): se usa Hono 4.
- **@cloudflare/vite-plugin 2** (salió el 8/12/2026): ya no lee `wrangler.jsonc` y pide un
  `cloudflare.config.ts` nuevo (`npx cf migrate --bundler vite`). Se usa la 1.72.
- **React Router 8** y **TypeScript 7**: se usan React Router 7 y TypeScript 6 (typescript-eslint
  todavía no soporta TypeScript 7).

Migrar cuando estén asentadas, de a una y con el CI en verde.

### 🟢 Vulnerabilidades reportadas por `npm audit`

Son todas de herramientas de desarrollo (`drizzle-kit`, `wrangler`, `miniflare`), no de lo que se
despliega. Revisar de vez en cuando con `npm audit` y actualizar cuando salgan versiones corregidas.
No correr `npm audit fix --force`: puede instalar versiones mayores incompatibles.

### 🟢 Backups

Correr `npm run db:backup` una vez por mes y guardar el archivo en un lugar seguro fuera del repo
(tiene datos de clientes). D1 además guarda 7 días de historial (Time Travel).
