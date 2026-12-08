import type { ReactNode } from "react";

/** Esqueleto de la grilla de obras mientras carga. */
export function GrillaCargando({ cantidad = 6 }: { cantidad?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Cargando obras"
    >
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] rounded-lg bg-papel-oscuro" />
          <div className="mt-3 h-5 w-2/3 rounded bg-papel-oscuro" />
          <div className="mt-2 h-4 w-1/3 rounded bg-papel-oscuro" />
        </div>
      ))}
    </div>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-tinta-suave" role="status">
      <span className="size-5 animate-spin rounded-full border-[3px] border-carton border-t-oxido" />
      {texto}
    </div>
  );
}

export function MensajeError({
  error,
  reintentar,
}: {
  error: Error | string;
  reintentar?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-dashed border-oxido/50 bg-oxido/5 px-6 py-8 text-center"
    >
      <p className="font-semibold text-oxido-oscuro">
        {typeof error === "string" ? error : error.message}
      </p>
      {reintentar && (
        <button type="button" onClick={reintentar} className="mt-4 boton-secundario boton-chico">
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-tinta/15 px-6 py-12 text-center text-tinta-suave">
      {children}
    </div>
  );
}
