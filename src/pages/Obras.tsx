import { NavLink, useSearchParams } from "react-router";
import { CATEGORIAS_OBRA, ETIQUETA_CATEGORIA_OBRA, type CategoriaObra } from "@shared/constantes";
import { GrillaCargando, MensajeError, Vacio } from "../components/Estados";
import { ObraCard } from "../components/ObraCard";
import { sitio } from "../content/sitio";
import { useApi } from "../hooks/useApi";
import { useSeo } from "../hooks/useSeo";
import { api } from "../lib/api";

const FILTROS_ESTADO = [
  { valor: "", texto: "Todas" },
  { valor: "disponible", texto: "Disponibles" },
  { valor: "vendida", texto: "Vendidas" },
] as const;

const claseChip = (activo: boolean) =>
  `inline-flex min-h-10 items-center rounded-full border-2 px-4 text-sm font-semibold transition ${
    activo
      ? "border-tinta bg-tinta text-papel"
      : "border-tinta/15 bg-white/60 hover:border-tinta/40"
  }`;

const claseSeccion = ({ isActive }: { isActive: boolean }) =>
  `-mb-px block border-b-[3px] pb-3 font-display text-lg font-bold whitespace-nowrap transition-colors ${
    isActive ? "border-oxido text-tinta" : "border-transparent text-tinta-suave hover:text-tinta"
  }`;

const SECCIONES = [
  { a: "/obras", texto: "Todas las obras" },
  ...CATEGORIAS_OBRA.map((c) => ({ a: `/${c}`, texto: ETIQUETA_CATEGORIA_OBRA[c] })),
];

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
    <button type="button" onClick={onClick} aria-pressed={activo} className={claseChip(activo)}>
      {children}
    </button>
  );
}

/** Listado de obras. Con `categoria` muestra solo esa sección de la tienda. */
export default function Obras({ categoria }: { categoria?: CategoriaObra }) {
  const titulo = categoria ? ETIQUETA_CATEGORIA_OBRA[categoria] : "Obras";
  const texto = categoria
    ? sitio.secciones[categoria].texto
    : "Cada pieza es única. Las vendidas quedan acá como parte del recorrido.";
  useSeo(titulo, texto);
  const [params, setParams] = useSearchParams();
  const estado = params.get("estado") ?? "";
  // Son pocas obras: se piden todas una vez y se filtran acá.
  const { data, error, recargar } = useApi(() => api.obras(), []);

  const cambiar = (clave: string, valor: string) => {
    const nuevos = new URLSearchParams(params);
    if (valor) nuevos.set(clave, valor);
    else nuevos.delete(clave);
    setParams(nuevos, { replace: true, preventScrollReset: true });
  };

  const visibles = (data ?? []).filter(
    (o) => (!estado || o.estado === estado) && (!categoria || o.categoria === categoria),
  );

  return (
    <div className="contenedor pt-10 sm:pt-14">
      <p className="cinta">Galería</p>
      <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">{titulo}</h1>
      <p className="mt-4 max-w-xl text-lg text-tinta-suave">{texto}</p>

      <nav aria-label="Secciones" className="mt-8 overflow-x-auto">
        <ul className="flex gap-7 border-b border-tinta/10">
          {SECCIONES.map((s) => (
            <li key={s.a}>
              <NavLink to={s.a} end className={claseSeccion}>
                {s.texto}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6" role="group" aria-label="Filtrar obras">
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
                <ObraCard
                  key={obra.id}
                  obra={obra}
                  prioridad={i < 2}
                  mostrarCategoria={!categoria}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
