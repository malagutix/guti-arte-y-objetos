import { useState } from "react";
import { Link } from "react-router";
import {
  ESTADOS_PEDIDO,
  ETIQUETA_ESTADO_OBRA,
  ETIQUETA_ESTADO_PEDIDO,
  type EstadoPedido,
} from "@shared/constantes";
import { formatFecha, formatPrecio } from "@shared/formato";
import type { Pedido } from "@shared/tipos";
import { telefonoParaWhatsapp, urlWhatsapp } from "@shared/whatsapp";
import { Cargando, MensajeError, Vacio } from "../../components/Estados";
import { IconoWhatsapp } from "../../components/Iconos";
import { useApi } from "../../hooks/useApi";
import { api } from "../../lib/api";
import { COLOR_ESTADO_OBRA, COLOR_ESTADO_PEDIDO } from "./estilos";

function TarjetaPedido({ pedido, onCambio }: { pedido: Pedido; onCambio: (p: Pedido) => void }) {
  const [concretando, setConcretando] = useState(false);
  const [marcarVendidas, setMarcarVendidas] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const whatsapp = telefonoParaWhatsapp(pedido.telefono);

  async function cambiarEstado(estado: EstadoPedido, vendidas = false) {
    setGuardando(true);
    setError(null);
    try {
      onCambio(
        await api.admin.cambiarEstadoPedido(pedido.id, { estado, marcarVendidas: vendidas }),
      );
      setConcretando(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <article className="tarjeta p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">
            #{pedido.id} · {pedido.nombre}
          </h2>
          <p className="text-sm text-tinta-suave">{formatFecha(pedido.creadoEn)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${COLOR_ESTADO_PEDIDO[pedido.estado]}`}
        >
          {ETIQUETA_ESTADO_PEDIDO[pedido.estado]}
        </span>
      </header>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a href={`tel:${pedido.telefono}`} className="enlace">
          {pedido.telefono}
        </a>
        {whatsapp && (
          <a
            href={urlWhatsapp(
              whatsapp,
              `¡Hola ${pedido.nombre}! Te escribo por el pedido que hiciste en la web.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-whatsapp hover:underline"
          >
            <IconoWhatsapp className="size-4" /> Escribirle
          </a>
        )}
        {pedido.email && (
          <a href={`mailto:${pedido.email}`} className="enlace">
            {pedido.email}
          </a>
        )}
      </div>

      <ul className="mt-4 divide-y divide-tinta/10 border-y border-tinta/10 text-sm">
        {pedido.items.map((item) => (
          <li key={item.obraId} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              {item.slug ? (
                <Link to={`/admin/obras/${item.obraId}`} className="font-semibold hover:underline">
                  {item.titulo}
                </Link>
              ) : (
                <span className="font-semibold">{item.titulo}</span>
              )}
              {item.estadoObra && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${COLOR_ESTADO_OBRA[item.estadoObra]}`}
                >
                  {ETIQUETA_ESTADO_OBRA[item.estadoObra]}
                </span>
              )}
            </span>
            <span className="shrink-0 tabular-nums">{formatPrecio(item.precio)}</span>
          </li>
        ))}
      </ul>
      {pedido.total !== null && (
        <p className="mt-2 text-right font-semibold tabular-nums">
          Total: {formatPrecio(pedido.total)}
        </p>
      )}
      {pedido.mensaje && (
        <blockquote className="mt-3 rounded-lg bg-papel p-3 text-sm whitespace-pre-line text-tinta-suave">
          {pedido.mensaje}
        </blockquote>
      )}

      {error && <p className="campo-error">{error}</p>}

      {concretando ? (
        <div className="mt-4 rounded-xl border-2 border-vidrio/30 bg-vidrio/5 p-4">
          <p className="font-semibold">¿Se concretó la venta?</p>
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={marcarVendidas}
              onChange={(e) => setMarcarVendidas(e.target.checked)}
              className="size-4 accent-vidrio"
            />
            Marcar sus obras como vendidas
          </label>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="boton boton-chico bg-vidrio text-white hover:bg-vidrio-oscuro"
              disabled={guardando}
              onClick={() => cambiarEstado("concretado", marcarVendidas)}
            >
              Sí, concretado
            </button>
            <button
              type="button"
              className="boton-secundario boton-chico"
              onClick={() => setConcretando(false)}
            >
              Volver
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-tinta-suave">Cambiar a:</span>
          {ESTADOS_PEDIDO.filter((e) => e !== pedido.estado).map((estado) => (
            <button
              key={estado}
              type="button"
              disabled={guardando}
              onClick={() =>
                estado === "concretado" ? setConcretando(true) : cambiarEstado(estado)
              }
              className="rounded-full border-2 border-tinta/15 bg-white px-3 py-1.5 text-sm font-semibold hover:border-tinta/40 disabled:opacity-50"
            >
              {ETIQUETA_ESTADO_PEDIDO[estado]}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

export default function PedidosAdmin() {
  const [filtro, setFiltro] = useState<EstadoPedido | "">("");
  const { data, error, cargando, recargar, actualizar } = useApi(
    () => api.admin.pedidos(filtro || undefined),
    [filtro],
  );

  return (
    <>
      <h1 className="text-3xl font-extrabold">Pedidos</h1>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {(["", ...ESTADOS_PEDIDO] as const).map((estado) => (
          <button
            key={estado}
            type="button"
            aria-pressed={filtro === estado}
            onClick={() => setFiltro(estado)}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
              filtro === estado
                ? "border-tinta bg-tinta text-papel"
                : "border-tinta/15 bg-white hover:border-tinta/40"
            }`}
          >
            {estado ? ETIQUETA_ESTADO_PEDIDO[estado] : "Todos"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {error ? (
          <MensajeError error={error} reintentar={recargar} />
        ) : !data || cargando ? (
          <Cargando />
        ) : data.length === 0 ? (
          <Vacio>
            {filtro
              ? `No hay pedidos en estado «${ETIQUETA_ESTADO_PEDIDO[filtro]}».`
              : "Todavía no llegaron pedidos."}
          </Vacio>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.map((pedido) => (
              <TarjetaPedido
                key={pedido.id}
                pedido={pedido}
                onCambio={(nuevo) =>
                  actualizar((lista) => lista.map((p) => (p.id === nuevo.id ? nuevo : p)))
                }
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
