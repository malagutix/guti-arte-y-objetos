import { useEffect, useState } from "react";
import type { SiteConfig } from "@shared/tipos";
import { api } from "../lib/api";

// Se pide una sola vez por visita y se comparte entre todos los componentes.
let pedido: Promise<SiteConfig> | null = null;
let cache: SiteConfig | null = null;

function cargarConfig(): Promise<SiteConfig> {
  pedido ??= api.config().then(
    (config) => (cache = config),
    (error) => {
      pedido = null; // permite reintentar en el próximo render
      throw error;
    },
  );
  return pedido;
}

/** Datos de contacto del artista (WhatsApp, Instagram, catálogo). null mientras carga. */
export function useConfig(): SiteConfig | null {
  const [config, setConfig] = useState<SiteConfig | null>(cache);
  useEffect(() => {
    if (cache) return;
    let vigente = true;
    cargarConfig().then(
      (c) => vigente && setConfig(c),
      () => {},
    );
    return () => {
      vigente = false;
    };
  }, []);
  return config;
}
