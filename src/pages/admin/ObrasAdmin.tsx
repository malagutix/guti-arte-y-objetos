import { Link } from "react-router";
import { ETIQUETA_CATEGORIA_OBRA, ETIQUETA_ESTADO_OBRA } from "@shared/constantes";
import { formatPrecio } from "@shared/formato";
import { Cargando, MensajeError, Vacio } from "../../components/Estados";
import { Imagen } from "../../components/Imagen";
import { useApi } from "../../hooks/useApi";
import { api } from "../../lib/api";
import { COLOR_ESTADO_OBRA } from "./estilos";

export default function ObrasAdmin() {
  const { data, error, recargar } = useApi(() => api.admin.obras(), []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Obras</h1>
        <Link to="/admin/obras/nueva" className="boton-primario boton-chico">
          + Nueva obra
        </Link>
      </div>

      <div className="mt-8">
        {error ? (
          <MensajeError error={error} reintentar={recargar} />
        ) : !data ? (
          <Cargando />
        ) : data.length === 0 ? (
          <Vacio>Todavía no hay obras. Cargá la primera con «Nueva obra».</Vacio>
        ) : (
          <ul className="divide-y divide-tinta/10 tarjeta">
            {data.map((obra) => (
              <li key={obra.id}>
                <Link
                  to={`/admin/obras/${obra.id}`}
                  className="flex items-center gap-4 p-3 transition hover:bg-papel sm:p-4"
                >
                  <Imagen
                    medio={obra.imagen}
                    alt=""
                    sizes="64px"
                    className="size-16 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold">
                      {obra.destacada && (
                        <span
                          className="mr-1.5 text-laton"
                          title="Destacada"
                          aria-label="Destacada"
                        >
                          ★
                        </span>
                      )}
                      {obra.titulo}
                    </p>
                    <p className="text-sm text-tinta-suave">
                      {formatPrecio(obra.precio)}
                      {obra.categoria && ` · ${ETIQUETA_CATEGORIA_OBRA[obra.categoria]}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${COLOR_ESTADO_OBRA[obra.estado]}`}
                  >
                    {ETIQUETA_ESTADO_OBRA[obra.estado]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
