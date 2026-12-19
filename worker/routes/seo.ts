import { asc, ne } from "drizzle-orm";
import { Hono } from "hono";
import type { Context } from "hono";
import { formatPrecio } from "@shared/formato";
import { CATEGORIAS_OBRA, ETIQUETA_ESTADO_OBRA } from "@shared/constantes";
import { obras } from "../../db/schema";
import type { AppEnv } from "../types";
import { buscarObraPublica } from "./obras";

const PAGINAS_FIJAS = [
  "/",
  "/obras",
  ...CATEGORIAS_OBRA.map((c) => `/${c}`),
  "/sobre",
  "/contacto",
];

function origenPublico(c: Context<AppEnv>): string {
  return c.env.PUBLIC_ORIGIN || "https://gutiarteyobjetos.com";
}

function escaparXml(texto: string): string {
  return texto.replace(/[<>&'"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function resumir(texto: string, max = 160): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  return limpio.length <= max ? limpio : `${limpio.slice(0, max - 1).trimEnd()}…`;
}

export const seoRoutes = new Hono<AppEnv>()
  .get("/robots.txt", (c) => {
    const origen = origenPublico(c);
    const lineas = [
      "User-agent: *",
      "Disallow: /admin",
      "Disallow: /api/",
      "",
      `Sitemap: ${origen}/sitemap.xml`,
    ];
    return c.text(`${lineas.join("\n")}\n`, 200, { "Cache-Control": "public, max-age=86400" });
  })
  .get("/sitemap.xml", async (c) => {
    const origen = origenPublico(c);
    const filas = await c
      .get("db")
      .select({ slug: obras.slug, actualizadoEn: obras.actualizadoEn })
      .from(obras)
      .where(ne(obras.estado, "oculta"))
      .orderBy(asc(obras.id));

    const urls = [
      ...PAGINAS_FIJAS.map((ruta) => `<url><loc>${escaparXml(origen + ruta)}</loc></url>`),
      ...filas.map(
        (f) =>
          `<url><loc>${escaparXml(`${origen}/obras/${f.slug}`)}</loc><lastmod>${f.actualizadoEn.slice(0, 10)}</lastmod></url>`,
      ),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
  })
  // HTML de cada obra con sus etiquetas Open Graph, para que el link se vea bien
  // al compartirlo por WhatsApp o Instagram (esos bots no ejecutan JavaScript).
  .get("/obras/:slug", async (c) => {
    const html = await c.env.ASSETS.fetch(c.req.raw);
    const obra = await buscarObraPublica(c.get("db"), c.req.param("slug"));
    if (!obra) return new Response(html.body, { status: 404, headers: html.headers });

    const titulo = `${obra.titulo} · Guti · Arte y Objetos`;
    const detalle = [
      obra.materiales && `Hecha con ${obra.materiales}.`,
      obra.estado === "disponible" ? formatPrecio(obra.precio) : ETIQUETA_ESTADO_OBRA[obra.estado],
    ]
      .filter(Boolean)
      .join(" ");
    const descripcion = resumir(
      obra.descripcion
        ? `${obra.descripcion} ${detalle}`
        : detalle || "Obra hecha con materiales reciclados.",
    );
    const url = new URL(`/obras/${obra.slug}`, origenPublico(c)).toString();
    const imagen = obra.imagen ? new URL(obra.imagen.url, origenPublico(c)).toString() : null;

    const setContent = (valor: string) => ({
      element(el: Element) {
        el.setAttribute("content", valor);
      },
    });

    const rewriter = new HTMLRewriter()
      .on("title", {
        element(el) {
          el.setInnerContent(titulo);
        },
      })
      .on('meta[name="description"]', setContent(descripcion))
      .on('meta[property="og:title"]', setContent(titulo))
      .on('meta[property="og:description"]', setContent(descripcion))
      .on('meta[property="og:type"]', setContent("product"));

    // Etiquetas que solo tienen sentido en la página de una obra.
    const extra = [
      `<link rel="canonical" href="${escaparXml(url)}">`,
      `<meta property="og:url" content="${escaparXml(url)}">`,
    ];
    if (imagen) {
      extra.push(`<meta property="og:image" content="${escaparXml(imagen)}">`);
      if (obra.imagen?.ancho && obra.imagen.alto) {
        extra.push(
          `<meta property="og:image:width" content="${obra.imagen.ancho}">`,
          `<meta property="og:image:height" content="${obra.imagen.alto}">`,
        );
      }
    }
    rewriter.on("head", {
      element(el) {
        el.append(extra.join(""), { html: true });
      },
    });

    return rewriter.transform(html);
  });
