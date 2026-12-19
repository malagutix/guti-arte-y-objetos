import { Link } from "react-router";
import { ETIQUETA_CATEGORIA_OBRA } from "@shared/constantes";
import { formatPrecio } from "@shared/formato";
import type { ObraResumen } from "@shared/tipos";
import { EstadoSello } from "./EstadoSello";
import { Imagen } from "./Imagen";

export function ObraCard({
  obra,
  prioridad = false,
  mostrarCategoria = true,
}: {
  obra: ObraResumen;
  prioridad?: boolean;
  /** En la página de una sección no hace falta repetir a qué sección pertenece. */
  mostrarCategoria?: boolean;
}) {
  const noDisponible = obra.estado !== "disponible";
  return (
    <Link to={`/obras/${obra.slug}`} className="group block focus-visible:outline-none">
      <div className="relative overflow-hidden rounded-lg bg-papel-oscuro shadow-[0_2px_0_rgba(0,0,0,0.06)] ring-oxido ring-offset-4 ring-offset-papel group-focus-visible:ring-2">
        <Imagen
          medio={obra.imagen}
          alt={obra.titulo}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
          prioridad={prioridad}
          className={`aspect-[4/5] w-full object-cover transition duration-500 ease-suave group-hover:scale-[1.03] ${noDisponible ? "saturate-[0.65]" : ""}`}
        />
        <EstadoSello estado={obra.estado} className="absolute top-4 right-3 shadow-sm" />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="text-lg leading-tight font-bold decoration-oxido decoration-2 underline-offset-4 group-hover:underline">
          {obra.titulo}
        </h3>
        <p
          className={`shrink-0 text-sm font-semibold tabular-nums ${noDisponible ? "text-tinta-suave line-through decoration-1" : "text-tinta"}`}
        >
          {obra.estado === "vendida" ? "" : formatPrecio(obra.precio)}
        </p>
      </div>
      {mostrarCategoria && obra.categoria && (
        <p className="mt-0.5 text-sm text-tinta-suave">{ETIQUETA_CATEGORIA_OBRA[obra.categoria]}</p>
      )}
    </Link>
  );
}
