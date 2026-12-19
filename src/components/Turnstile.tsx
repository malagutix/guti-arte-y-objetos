import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
          theme?: "light";
        },
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export function Turnstile({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const contenedor = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey) return;
    let cancelado = false;

    async function cargar() {
      if (
        !document.querySelector(
          'script[src="https://challenges.cloudflare.com/turnstile/v0/api.js"]',
        )
      ) {
        await new Promise<void>((resolver, rechazar) => {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
          script.async = true;
          script.onload = () => resolver();
          script.onerror = () => rechazar(new Error("No se pudo cargar Turnstile."));
          document.head.appendChild(script);
        });
      }
      if (cancelado || !contenedor.current || !window.turnstile) return;
      widgetId.current = window.turnstile.render(contenedor.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
        theme: "light",
      });
    }

    void cargar();
    return () => {
      cancelado = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
    };
  }, [siteKey, onToken]);

  if (!siteKey) return null;
  return <div ref={contenedor} className="min-h-16" aria-label="Verificación de seguridad" />;
}
