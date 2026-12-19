// Carga obras nuevas a partir de una carpeta de fotos, usando la API del admin (igual que el panel).
//
// Cada foto es una obra; las que comparten nombre y terminan en _1, _2, _3... son fotos de la misma
// obra, en ese orden. Los "_" del nombre se leen como espacios: "Un_gran_pez_2.jpg" es la foto 2 de
// "Un gran pez". Solo se carga el título: el resto de los datos se completa después en el panel.
// Las fotos se achican y se pasan a WebP (1600 px + miniatura de 640 px), como hace el panel.
// Si ya hay una obra con el mismo título, se saltea: correrlo dos veces no duplica nada.
//
// Uso:
//   node scripts/importar-obras.ts <carpeta> --dry-run          (muestra qué cargaría, sin tocar nada)
//   GUTI_ADMIN_PASSWORD=... node scripts/importar-obras.ts <carpeta> [--url http://localhost:5173]
//                                                         [--estado oculta|disponible]
//                                                         [--categoria piezas-unicas|utilitario-y-decoracion]
// Por defecto las obras se crean ocultas, para que no aparezcan en la web hasta completarlas,
// y en la sección Piezas únicas (después se puede cambiar en el panel).
import { readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { CATEGORIAS_OBRA, ESTADOS_OBRA } from "../shared/constantes.ts";
import type { ObraInput } from "../shared/schemas.ts";

const EXTENSIONES = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// Nombres de archivo con erratas, para que sus fotos se junten con las de la obra correcta.
const CORRECCIONES: Record<string, string> = {
  "Ballenas marplatenese": "Ballenas marplatenses",
};

interface ObraACargar {
  titulo: string;
  fotos: { archivo: string; numero: number }[];
}

function agrupar(carpeta: string): ObraACargar[] {
  const porTitulo = new Map<string, ObraACargar>();
  for (const archivo of readdirSync(carpeta)) {
    const extension = extname(archivo);
    if (!EXTENSIONES.has(extension.toLowerCase())) continue;
    const nombre = archivo.slice(0, -extension.length).normalize("NFC").replaceAll("_", " ").trim();
    const partes = /^(.*\S)\s+(\d+)$/.exec(nombre);
    const base = partes ? partes[1] : nombre;
    const titulo = CORRECCIONES[base] ?? base;
    const obra = porTitulo.get(titulo) ?? { titulo, fotos: [] };
    obra.fotos.push({ archivo: join(carpeta, archivo), numero: partes ? Number(partes[2]) : 0 });
    porTitulo.set(titulo, obra);
  }
  const obras = [...porTitulo.values()];
  for (const obra of obras) obra.fotos.sort((a, b) => a.numero - b.numero);
  return obras.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
}

async function prepararFoto(ruta: string) {
  // rotate() sin argumentos aplica la orientación EXIF de las fotos del celular.
  const original = sharp(readFileSync(ruta)).rotate();
  const lado = (max: number) =>
    ({ width: max, height: max, fit: "inside", withoutEnlargement: true }) as const;
  const principal = await original
    .clone()
    .resize(lado(1600))
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });
  const mini = await original.clone().resize(lado(640)).webp({ quality: 80 }).toBuffer();
  return {
    principal: principal.data,
    mini,
    ancho: principal.info.width,
    alto: principal.info.height,
  };
}

class ClienteAdmin {
  private cookie = "";
  private readonly url: string;
  constructor(url: string) {
    this.url = url;
  }

  async pedir(ruta: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set("Origin", this.url); // lo exige la protección CSRF del admin
    if (this.cookie) headers.set("Cookie", this.cookie);
    const respuesta = await fetch(`${this.url}/api/admin${ruta}`, { ...init, headers });
    if (!respuesta.ok) {
      throw new Error(
        `${init.method ?? "GET"} ${ruta}: ${respuesta.status} ${await respuesta.text()}`,
      );
    }
    return respuesta;
  }

  async entrar(password: string) {
    const respuesta = await this.pedir("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const sesion = respuesta.headers.getSetCookie().find((c) => c.startsWith("guti_sesion="));
    if (!sesion) throw new Error("El login no devolvió la cookie de sesión.");
    this.cookie = sesion.split(";")[0];
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string", default: "http://localhost:5173" },
    estado: { type: "string", default: "oculta" },
    categoria: { type: "string", default: "piezas-unicas" },
    "dry-run": { type: "boolean", default: false },
  },
});

const carpeta = positionals[0];
if (!carpeta) {
  console.error("Falta la carpeta. Uso: node scripts/importar-obras.ts <carpeta> [--dry-run]");
  process.exit(1);
}
const estado = values.estado as ObraInput["estado"];
if (!ESTADOS_OBRA.includes(estado)) {
  console.error(`Estado inválido: ${values.estado}. Opciones: ${ESTADOS_OBRA.join(", ")}`);
  process.exit(1);
}

const categoria = values.categoria as ObraInput["categoria"];
if (!CATEGORIAS_OBRA.includes(categoria)) {
  console.error(`Sección inválida: ${values.categoria}. Opciones: ${CATEGORIAS_OBRA.join(", ")}`);
  process.exit(1);
}

const obras = agrupar(carpeta);
console.log(`${obras.length} obras en ${carpeta}:`);
for (const obra of obras) console.log(`  ${obra.titulo} (${obra.fotos.length} foto/s)`);

if (values["dry-run"]) process.exit(0);

const password = process.env.GUTI_ADMIN_PASSWORD;
if (!password) {
  console.error("Falta la contraseña del admin en la variable GUTI_ADMIN_PASSWORD.");
  process.exit(1);
}

const url = values.url.replace(/\/+$/, "");
const admin = new ClienteAdmin(url);
await admin.entrar(password);
const existentes = new Set(
  ((await (await admin.pedir("/obras")).json()) as { titulo: string }[]).map((o) => o.titulo),
);

console.log(`\nCargando en ${url} con estado «${estado}» en la sección «${categoria}»...`);
// El sitio muestra primero las más nuevas: se crean al revés para que queden en orden alfabético.
for (const obra of [...obras].reverse()) {
  if (existentes.has(obra.titulo)) {
    console.log(`  = ${obra.titulo}: ya existe, se saltea`);
    continue;
  }
  const datos: ObraInput = {
    titulo: obra.titulo,
    categoria,
    estado,
    precio: null,
    anio: null,
    destacada: false,
    orden: 0,
  };
  const creada = (await (
    await admin.pedir("/obras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    })
  ).json()) as { id: number; slug: string };

  for (const foto of obra.fotos) {
    const { principal, mini, ancho, alto } = await prepararFoto(foto.archivo);
    const form = new FormData();
    form.append("archivo", new File([principal], "foto.webp", { type: "image/webp" }));
    form.append("mini", new File([mini], "mini.webp", { type: "image/webp" }));
    form.append("ancho", String(ancho));
    form.append("alto", String(alto));
    await admin.pedir(`/obras/${creada.id}/medios`, { method: "POST", body: form });
  }
  console.log(`  + ${obra.titulo} → /obras/${creada.slug} (${obra.fotos.length} foto/s)`);
}
console.log("\nListo.");
