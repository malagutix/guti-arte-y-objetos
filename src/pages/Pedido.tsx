import { useCallback, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { formatPrecio } from "@shared/formato";
import { erroresPorCampo, pedidoInputSchema } from "@shared/schemas";
import type { PedidoCreado } from "@shared/tipos";
import { Campo, Honeypot } from "../components/Campo";
import { MensajeError, Vacio } from "../components/Estados";
import { IconoCerrar, IconoWhatsapp } from "../components/Iconos";
import { Turnstile } from "../components/Turnstile";
import { useCarrito } from "../hooks/useCarrito";
import { useSeo } from "../hooks/useSeo";
import { api, ApiError } from "../lib/api";
import { useConfig } from "../hooks/useConfig";

const VACIO = { nombre: "", telefono: "", email: "", mensaje: "", website: "", turnstileToken: "" };

function Exito({ pedido }: { pedido: PedidoCreado }) {
  return (
    <div className="mx-auto max-w-xl py-10 text-center" role="status">
      <p className="sello border-vidrio text-vidrio">Pedido #{pedido.id}</p>
      <h1 className="mt-8 text-4xl font-extrabold sm:text-5xl">¡Listo! Ahora mandá el mensaje</h1>
      <p className="mt-4 text-lg text-tinta-suave">
        Tu pedido quedó registrado. Abrimos WhatsApp con el mensaje armado: solo falta tocar
        <strong> Enviar</strong> para que Guti lo reciba y coordinen el pago y la entrega.
      </p>
      <a href={pedido.whatsappUrl} className="mt-8 boton-whatsapp w-full sm:w-auto">
        <IconoWhatsapp className="size-5" /> Abrir WhatsApp
      </a>
      <p className="mt-4 text-sm text-tinta-suave">¿No se abrió solo? Tocá el botón de arriba.</p>
      <Link to="/obras" className="mt-10 inline-block enlace">
        Seguir mirando obras
      </Link>
    </div>
  );
}

export default function Pedido() {
  useSeo("Tu pedido", null, true);
  const config = useConfig();
  const carrito = useCarrito();
  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [creado, setCreado] = useState<PedidoCreado | null>(null);
  const cambiarTurnstile = useCallback((token: string) => {
    setDatos((d) => ({ ...d, turnstileToken: token }));
  }, []);

  if (creado) {
    return (
      <div className="contenedor">
        <Exito pedido={creado} />
      </div>
    );
  }

  const conPrecio = carrito.items.filter((i) => i.precio !== null);
  const total = conPrecio.reduce((suma, i) => suma + (i.precio ?? 0), 0);
  const hayAConsultar = conPrecio.length < carrito.items.length;

  const cambiar = (campo: keyof typeof VACIO) => (valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErrorGeneral(null);
    const entrada = { ...datos, obraIds: carrito.items.map((i) => i.id) };
    const validacion = pedidoInputSchema.safeParse(entrada);
    if (!validacion.success) {
      setErrores(erroresPorCampo(validacion.error));
      return;
    }

    setEnviando(true);
    try {
      const pedido = await api.crearPedido(entrada);
      carrito.vaciar();
      setCreado(pedido);
      window.scrollTo({ top: 0 });
      window.location.assign(pedido.whatsappUrl);
    } catch (err) {
      if (err instanceof ApiError && err.body.noDisponibles?.length) {
        const titulos = carrito.items
          .filter((i) => err.body.noDisponibles!.includes(i.id))
          .map((i) => `«${i.titulo}»`)
          .join(", ");
        carrito.quitarVarios(err.body.noDisponibles);
        setErrorGeneral(
          `${titulos} ya no está disponible y la sacamos de tu pedido. Revisá y volvé a enviarlo.`,
        );
      } else if (err instanceof ApiError && err.body.campos) {
        setErrores(err.body.campos);
      } else {
        setErrorGeneral(err instanceof Error ? err.message : "No pudimos enviar el pedido.");
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="contenedor pt-10 sm:pt-14">
      <p className="cinta">Pedido</p>
      <h1 className="mt-5 text-5xl font-extrabold tracking-tight">Tu pedido</h1>

      {errorGeneral && (
        <div className="mt-8">
          <MensajeError error={errorGeneral} />
        </div>
      )}

      {carrito.items.length === 0 ? (
        <div className="mt-10">
          <Vacio>
            <p className="text-lg">Todavía no agregaste obras.</p>
            <Link to="/obras" className="mt-6 boton-primario">
              Ver las obras
            </Link>
          </Vacio>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <section aria-labelledby="titulo-obras">
            <h2 id="titulo-obras" className="sr-only">
              Obras elegidas
            </h2>
            <ul className="divide-y divide-tinta/10 border-y border-tinta/10">
              {carrito.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <Link to={`/obras/${item.slug}`} className="shrink-0">
                    {item.imagen ? (
                      <img
                        src={item.imagen}
                        alt=""
                        width={80}
                        height={100}
                        className="h-25 w-20 rounded-md bg-papel-oscuro object-cover"
                      />
                    ) : (
                      <span className="block h-25 w-20 rounded-md bg-papel-oscuro" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/obras/${item.slug}`}
                      className="font-display text-lg font-bold hover:underline"
                    >
                      {item.titulo}
                    </Link>
                    <p className="text-tinta-suave tabular-nums">{formatPrecio(item.precio)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => carrito.quitar(item.id)}
                    className="inline-flex size-11 items-center justify-center rounded-full text-tinta-suave hover:bg-tinta/5 hover:text-oxido-oscuro"
                    aria-label={`Quitar ${item.titulo} del pedido`}
                  >
                    <IconoCerrar className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-baseline justify-between">
              <span className="font-mono text-xs tracking-widest text-tinta-suave uppercase">
                Total
              </span>
              <span className="font-display text-3xl font-bold tabular-nums">
                {conPrecio.length > 0 ? formatPrecio(total) : "A consultar"}
              </span>
            </div>
            {hayAConsultar && conPrecio.length > 0 && (
              <p className="mt-1 text-right text-sm text-tinta-suave">
                + obras con precio a consultar
              </p>
            )}
            <p className="mt-6 rounded-xl bg-cinta/60 p-4 text-sm text-tinta-suave">
              En la web no se paga nada. Al enviar el pedido se abre WhatsApp con el detalle, y ahí
              coordinan el pago y la entrega o el retiro en Mar del Plata.
            </p>
          </section>

          <section aria-labelledby="titulo-datos" className="tarjeta p-6 sm:p-8">
            <h2 id="titulo-datos" className="text-2xl font-extrabold">
              Tus datos
            </h2>
            <form onSubmit={enviar} noValidate className="relative mt-6 space-y-5">
              <Campo
                label="Nombre"
                name="nombre"
                autoComplete="name"
                required
                value={datos.nombre}
                onChange={(e) => cambiar("nombre")(e.target.value)}
                error={errores.nombre}
              />
              <Campo
                label="Teléfono"
                name="telefono"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="223 123 4567"
                value={datos.telefono}
                onChange={(e) => cambiar("telefono")(e.target.value)}
                error={errores.telefono}
              />
              <Campo
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                opcional
                value={datos.email}
                onChange={(e) => cambiar("email")(e.target.value)}
                error={errores.email}
              />
              <Campo
                label="Mensaje"
                name="mensaje"
                multilinea
                opcional
                placeholder="¿Alguna pregunta o comentario?"
                value={datos.mensaje}
                onChange={(e) => cambiar("mensaje")(e.target.value)}
                error={errores.mensaje}
              />
              <Honeypot valor={datos.website} onChange={cambiar("website")} />
              <Turnstile siteKey={config?.turnstileSiteKey ?? ""} onToken={cambiarTurnstile} />
              {errores.obraIds && <p className="campo-error">{errores.obraIds}</p>}
              <button type="submit" className="boton-whatsapp w-full" disabled={enviando}>
                <IconoWhatsapp className="size-5" />
                {enviando ? "Enviando…" : "Enviar pedido por WhatsApp"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
