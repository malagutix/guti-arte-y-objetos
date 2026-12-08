import type { Medio } from "@shared/tipos";

interface Props {
  medio: Medio | null;
  alt?: string;
  className?: string;
  /** Ancho aproximado en pantalla, para que el navegador elija la versión justa. */
  sizes?: string;
  prioridad?: boolean;
}

/** Imagen de una obra: usa la miniatura cuando alcanza y declara ancho/alto para no mover la página. */
export function Imagen({ medio, alt, className = "", sizes = "100vw", prioridad = false }: Props) {
  if (!medio) {
    return (
      <div
        className={`flex items-center justify-center bg-papel-oscuro font-mono text-xs tracking-widest text-tinta-suave uppercase ${className}`}
        role="img"
        aria-label={alt ?? "Obra sin foto"}
      >
        Sin foto
      </div>
    );
  }

  const srcSet =
    medio.urlMini && medio.ancho
      ? `${medio.urlMini} 640w, ${medio.url} ${medio.ancho}w`
      : undefined;

  return (
    <img
      src={medio.url}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={medio.ancho ?? undefined}
      height={medio.alto ?? undefined}
      alt={medio.alt ?? alt ?? ""}
      loading={prioridad ? "eager" : "lazy"}
      fetchPriority={prioridad ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
