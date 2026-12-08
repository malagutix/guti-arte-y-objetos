import { formatFecha } from "@shared/formato";
import type { Consulta } from "@shared/tipos";
import { Cargando, MensajeError, Vacio } from "../../components/Estados";
import { useApi } from "../../hooks/useApi";
import { api } from "../../lib/api";

export default function ConsultasAdmin() {
  const { data, error, recargar, actualizar } = useApi(() => api.admin.consultas(), []);

  async function marcar(consulta: Consulta) {
    try {
      const nueva = await api.admin.marcarConsulta(consulta.id, !consulta.leida);
      actualizar((lista) => lista.map((c) => (c.id === nueva.id ? nueva : c)));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "No se pudo actualizar.");
    }
  }

  const sinLeer = data?.filter((c) => !c.leida).length ?? 0;

  return (
    <>
      <h1 className="text-3xl font-extrabold">
        Consultas{" "}
        {sinLeer > 0 && (
          <span className="ml-2 rounded-full bg-oxido px-3 py-1 align-middle text-sm text-white">
            {sinLeer} sin leer
          </span>
        )}
      </h1>
      <div className="mt-6">
        {error ? (
          <MensajeError error={error} reintentar={recargar} />
        ) : !data ? (
          <Cargando />
        ) : data.length === 0 ? (
          <Vacio>Todavía no llegaron consultas desde el formulario de contacto.</Vacio>
        ) : (
          <ul className="space-y-3">
            {data.map((c) => (
              <li
                key={c.id}
                className={`tarjeta p-5 ${c.leida ? "opacity-70" : "border-l-4 border-l-oxido"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-bold">{c.nombre}</p>
                    <p className="text-sm text-tinta-suave">
                      {c.contacto} · {formatFecha(c.creadoEn)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => marcar(c)}
                    className="rounded-full border-2 border-tinta/15 bg-white px-3 py-1.5 text-sm font-semibold hover:border-tinta/40"
                  >
                    {c.leida ? "Marcar como no leída" : "Marcar como leída"}
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-line">{c.mensaje}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
