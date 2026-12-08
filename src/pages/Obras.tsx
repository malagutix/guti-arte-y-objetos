import { useSearchParams } from "react-router";
import { GrillaCargando, MensajeError, Vacio } from "../components/Estados";
import { ObraCard } from "../components/ObraCard";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { api } from "../lib/api";

const FILTROS_ESTADO = [
  { valor: "", texto: "Todas" },
  { valor: "disponible", texto: "Disponibles" },
  { valor: "vendida", texto: "Vendidas" },
] as const;

function Chip({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`min-h-10 rounded-full border-2 px-4 text-sm font-semibold transition ${
        activo
          ? "border-tinta bg-tinta text-papel"
          : "border-tinta/15 bg-white/60 hover:border-tinta/40"
      }`}
    >
      {children}
    </button>
  );
}

export default function Obras() {
  useSeo(
    "Obras",
    "Galería de obras hechas con materiales reciclados: lámparas, esculturas, cuadros y objetos únicos.",
  );
  const [params, setParams] = useSearchParams();
  const estado = params.get("estado") ?? "";
  const categoria = params.get("categoria") ?? "";
  // Son pocas obras: se piden todas una vez y se filtran acá.
  const { data, error, recargar } = useApi(() => api.obras(), []);

  const cambiar = (clave: string, valor: string) => {
    const nuevos = new URLSearchParams(params);
    if (valor) nuevos.set(clave, valor);
    else nuevos.delete(clave);
    setParams(nuevos, { replace: true, preventScrollReset: true });
  };

  const categorias = [...new Set((data ?? []).map((o) => o.categoria).filter(Boolean))] as string[];
  const visibles = (data ?? []).filter(
    (o) => (!estado || o.estado === estado) && (!categoria || o.categoria === categoria),
  );

  return (
    <div className="contenedor pt-10 sm:pt-14">
      <p className="cinta">Galería</p>
      <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">Obras</h1>
      <p className="mt-4 max-w-xl text-lg text-tinta-suave">
        Cada pieza es única. Las vendidas quedan acá como parte del recorrido.
      </p>

      <div className="mt-8 flex flex-col gap-3" role="group" aria-label="Filtrar obras">
        <div className="flex flex-wrap gap-2">
          {FILTROS_ESTADO.map((f) => (
            <Chip
              key={f.valor}
              activo={estado === f.valor}
              onClick={() => cambiar("estado", f.valor)}
            >
              {f.texto}
            </Chip>
          ))}
        </div>
        {categorias.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <Chip activo={!categoria} onClick={() => cambiar("categoria", "")}>
              Todo tipo
            </Chip>
            {categorias.map((c) => (
              <Chip key={c} activo={categoria === c} onClick={() => cambiar("categoria", c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10">
        {error ? (
          <MensajeError error={error} reintentar={recargar} />
        ) : !data ? (
          <GrillaCargando />
        ) : visibles.length === 0 ? (
          <Vacio>No hay obras con ese filtro por ahora.</Vacio>
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {visibles.length} obras
            </p>
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {visibles.map((obra, i) => (
                <ObraCard key={obra.id} obra={obra} prioridad={i < 2} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
