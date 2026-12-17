# Pendientes

Estado al 14 de diciembre de 2026: la primera versión funciona en producción en
`https://gutiarteyobjetos.com`, con redirección de `www.gutiarteyobjetos.com` al dominio raíz.

## Configuración de seguridad pendiente en servicios externos

Estas acciones ya tienen el código o el workflow preparado, pero requieren datos configurados
fuera del repositorio:

1. Crear un widget Turnstile en el dashboard de Cloudflare.
   - Guardar el site key en `TURNSTILE_SITE_KEY`.
   - Ejecutar `npx wrangler secret put TURNSTILE_SECRET_KEY`.
   - Cargar el site key en `wrangler.jsonc` antes de desplegar.
2. Proteger `/admin` con Cloudflare Access y exigir acceso por correo o passkey.
3. Activar el WAF administrado de Cloudflare y reglas de rate limiting para `/api/admin/*`,
   `/api/pedidos` y `/api/consultas`.
4. Cargar `CLOUDFLARE_API_TOKEN` como secret en GitHub para habilitar el workflow de deploy.
5. En GitHub, exigir revisión y CI verde antes de fusionar a `main`.

Prioridad: 🔴 bloquea el lanzamiento · 🟡 conviene antes de lanzar · 🟢 mejora para más adelante.

---

## Próximo paso recomendado

1. 🔴 Cambiar la contraseña de producción si fue compartida.
2. 🔴 Hacer el primer commit y proteger `main` con revisión y CI verde.
3. 🔴 Configurar el deploy automático desde `main`.
4. 🔴 Completar las obras, textos y fotos reales.
5. 🟡 Probar el pedido completo y la carga desde el celular.
6. 🟡 Agregar la imagen OG de inicio y verificar WhatsApp e Instagram.
7. 🟢 Decidir si comprar un dominio propio `.com`.

---

## 1. Antes del lanzamiento

### 🔴 Cambiar la contraseña de producción

Si se considera insegura por haber sido compartida, reemplazarla:

```bash
npm run hash-password -- "nueva-contraseña"
npx wrangler secret put ADMIN_PASSWORD_HASH
```

Conservar la nueva contraseña fuera del repositorio y de los mensajes.

### 🔴 Hacer el primer commit

Todo el proyecto tiene cambios sin commitear en `main`.

- Revisar que `.dev.vars` no aparezca en `git status`.
- Crear el commit base y subirlo al repositorio.

### 🔴 Configurar GitHub

- Sumar al compañero como colaborador del repo `malagutix/guti-arte-y-objetos`.
- Proteger `main`: exigir Pull Request, revisión y CI verde.
- Cargar este archivo como issues si se prefiere llevar el seguimiento desde GitHub.

### 🔴 Actualizar npm en cada máquina

El equipo debe usar npm 11 o más nuevo:

```bash
npm install -g npm@11
npm -v
```

Con npm 11 se evita el error conocido de npm 10.2.3 al instalar scripts de `workerd` y `esbuild`.

---

## 2. Publicación continua

### 🔴 Deploy automático desde `main`

El proyecto ya se desplegó manualmente en Cloudflare. Falta conectar la publicación continua.

Opciones:

- **Workers Builds:** conectar el repositorio desde Cloudflare sin guardar tokens en GitHub.
- **GitHub Actions:** guardar un token de API de Cloudflare como secret del repositorio.

Para Workers Builds:

- Rama: `main`
- Comando de build: `npm run build`
- Comando de deploy: `npx wrangler deploy`

---

## 3. Contenido real

### 🔴 Cargar las obras reales

Completar las obras y sus medios desde `/admin`.

- Usar archivos originales de alta calidad.
- Completar título, descripción, materiales, medidas, año, categoría y precio.
- Subir fotos y, si corresponde, videos MP4.

No ejecutar `npm run db:seed -- --remote`: borra obras, pedidos y consultas de producción.

### 🔴 Textos del artista

Reemplazar los textos provisorios de inicio y "Sobre Guti" en `src/content/sitio.ts`.

Revisar especialmente la frase sobre el pago, la entrega y el retiro en Mar del Plata.

### 🔴 Fotos del taller

Reemplazar `public/img/taller-1.svg` y `public/img/taller-2.svg`.

Usar fotos reales en JPG o WebP, de aproximadamente `1200 × 1500 px`, y actualizar las referencias si
cambian las rutas.

### 🟡 Link en la bio de Instagram

Poner la URL final del sitio en la bio de `@guti.arteyobjetos`.

---

## 4. Pruebas antes del lanzamiento

### 🟡 Pedido completo desde un celular

Comprobar desde un teléfono:

- La obra se agrega al carrito.
- Los datos del pedido se guardan.
- WhatsApp se abre con el número correcto y el mensaje armado.
- El carrito queda vacío después de enviar.
- El pedido aparece en `/admin/pedidos`.

### 🟡 Subida desde el celular del artista

Probar desde el teléfono que usará Guti:

- Crear una obra desde `/admin`.
- Subir una foto HEIC o JPG.
- Subir un video MP4 de hasta 50 MB.
- Verificar portada, dimensiones y visualización en la galería.

---

## 5. Compartidos y dominio

### 🟡 Imagen para compartir el inicio

`index.html` no tiene `og:image`. Agregar una foto real de `1200 × 630 px` en `public/` y referenciarla
como URL absoluta.

### 🟡 Verificar vistas previas

- Probar una obra en WhatsApp e Instagram.
- Confirmar que `robots.txt` y `sitemap.xml` usan el dominio real.
- Activar Cloudflare Web Analytics si se desea medir visitas.

### 🟢 Dominio propio

Hasta comprar un dominio, se usa `*.workers.dev`.

Al comprar uno, conectarlo desde Cloudflare Workers con un dominio personalizado; el certificado HTTPS
se configura automáticamente.

---

## 6. Mejoras opcionales

### 🟢 Aviso al artista por email

Hoy las consultas y pedidos quedan visibles en `/admin` y los pedidos se cierran por WhatsApp. Se puede
agregar notificación por email si se considera necesario.

### 🟢 Foco en el primer error

Mejorar los formularios de pedido y contacto para llevar el foco al primer campo inválido.

### 🟢 Restauración del scroll

Si recargar una página conserva la posición incorrecta, pasar a `<ScrollRestoration />` una clave basada
en `location.pathname`.

### 🟢 Portada para videos

Generar una imagen de portada al subir un video.

### 🟢 Archivos huérfanos en R2

Agregar limpieza si falla el registro en D1 después de subir un archivo.

### 🟢 Categorías administrables

Actualmente las categorías son texto libre con sugerencias de las categorías existentes.

---

## 7. Mantenimiento

### 🟡 Peso del JavaScript público

El bundle público ocupa aproximadamente 140 KB gzip. Medir nuevamente solo si afecta la experiencia
desde Instagram en celulares.

### 🟢 Actualizaciones de dependencias

Migrar las dependencias solo cuando estén asentadas y con CI verde:

- Hono 5
- @cloudflare/vite-plugin 2
- React Router 8
- TypeScript 7

### 🟢 Vulnerabilidades de herramientas de desarrollo

Revisar `npm audit` periódicamente y actualizar solo cuando existan versiones compatibles. No usar
`npm audit fix --force`.

### 🟢 Backups

Correr `npm run db:backup` una vez por mes y guardar el archivo fuera del repositorio. D1 también
conserva historial para restauración por 7 días.
