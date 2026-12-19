import { useEffect } from "react";

const SITIO = "Guti · Arte y Objetos";
const DESCRIPCION_BASE =
  "Arte en vidrio y objetos hechos a mano en Mar del Plata: vitrofusión, madera y hierro con inspiración marina. Mirá las obras disponibles y hacé tu pedido por WhatsApp.";

function setMeta(selector: string, atributo: string, valor: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    const [, attr, nombre] = selector.match(/\[(name|property)="([^"]+)"\]/) ?? [];
    if (attr && nombre) el.setAttribute(attr, nombre);
    document.head.appendChild(el);
  }
  el.setAttribute(atributo, valor);
}

/** Título y descripción de cada página (pestaña del navegador y buscadores). */
export function useSeo(titulo?: string | null, descripcion?: string | null, noIndexar = false) {
  useEffect(() => {
    const origen = "https://gutiarteyobjetos.com";
    const url = new URL(window.location.pathname + window.location.search, origen).toString();
    const tituloCompleto = titulo ? `${titulo} · ${SITIO}` : `${SITIO} — Vitrofusión y arte marino`;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
    document.title = tituloCompleto;
    setMeta('meta[name="description"]', "content", descripcion || DESCRIPCION_BASE);
    setMeta('meta[property="og:title"]', "content", tituloCompleto);
    setMeta('meta[property="og:description"]', "content", descripcion || DESCRIPCION_BASE);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[name="robots"]', "content", noIndexar ? "noindex, nofollow" : "index, follow");
  }, [titulo, descripcion, noIndexar]);
}
