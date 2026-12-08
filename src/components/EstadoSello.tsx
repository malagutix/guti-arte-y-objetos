import { ETIQUETA_ESTADO_OBRA, type EstadoObra } from "@shared/constantes";

const estilos: Partial<Record<EstadoObra, string>> = {
  vendida: "border-oxido text-oxido-oscuro bg-papel/90",
  reservada: "border-vidrio text-vidrio bg-papel/90",
  oculta: "border-tinta-suave text-tinta-suave bg-papel/90",
};

/** Sello tipo "goma" para las obras que no están disponibles. */
export function EstadoSello({
  estado,
  className = "",
}: {
  estado: EstadoObra;
  className?: string;
}) {
  if (estado === "disponible") return null;
  return (
    <span className={`sello ${estilos[estado]} ${className}`}>{ETIQUETA_ESTADO_OBRA[estado]}</span>
  );
}
