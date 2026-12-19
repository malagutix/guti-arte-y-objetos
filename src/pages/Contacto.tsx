import { useCallback, useState, type FormEvent } from "react";
import { consultaInputSchema, erroresPorCampo } from "@shared/schemas";
import { urlWhatsapp } from "@shared/whatsapp";
import { Campo, Honeypot } from "../components/Campo";
import { MensajeError } from "../components/Estados";
import { IconoCatalogo, IconoInstagram, IconoWhatsapp } from "../components/Iconos";
import { Turnstile } from "../components/Turnstile";
import { sitio } from "../content/sitio";
import { useConfig } from "../hooks/useConfig";
import { useSeo } from "../hooks/useSeo";
import { api, ApiError } from "../lib/api";

const VACIO = { nombre: "", contacto: "", mensaje: "", website: "", turnstileToken: "" };

export default function Contacto() {
  useSeo("Contacto", "Escribile a Guti por WhatsApp, Instagram o desde el formulario de contacto.");
  const config = useConfig();
  const [datos, setDatos] = useState(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [estado, setEstado] = useState<"listo" | "enviando" | "enviado">("listo");
  const cambiarTurnstile = useCallback((token: string) => {
    setDatos((d) => ({ ...d, turnstileToken: token }));
  }, []);

  const cambiar = (campo: keyof typeof VACIO) => (valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErrorGeneral(null);
    const validacion = consultaInputSchema.safeParse(datos);
    if (!validacion.success) {
      setErrores(erroresPorCampo(validacion.error));
      return;
    }
    setEstado("enviando");
    try {
      await api.crearConsulta(datos);
      setEstado("enviado");
      setDatos(VACIO);
    } catch (err) {
      setEstado("listo");
      if (err instanceof ApiError && err.body.campos) setErrores(err.body.campos);
      else setErrorGeneral(err instanceof Error ? err.message : "No pudimos enviar el mensaje.");
    }
  }

  const canales = config
    ? [
        {
          href: urlWhatsapp(config.whatsappNumber, "¡Hola Guti! Quería hacerte una consulta."),
          titulo: "WhatsApp",
          texto: "La forma más rápida de hablar.",
          Icono: IconoWhatsapp,
          clase: "bg-whatsapp text-white",
        },
        {
          href: config.catalogoUrl,
          titulo: "Catálogo de WhatsApp",
          texto: "Las obras también están ahí.",
          Icono: IconoCatalogo,
          clase: "bg-vidrio text-papel",
        },
        {
          href: config.instagramUrl,
          titulo: "Instagram",
          texto: sitio.instagramUsuario,
          Icono: IconoInstagram,
          clase: "bg-tinta text-papel",
        },
      ]
    : [];

  return (
    <div className="contenedor pt-10 sm:pt-14">
      <p className="cinta">Contacto</p>
      <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">Hablemos</h1>
      <p className="mt-4 max-w-xl text-lg text-tinta-suave">
        Consultas, encargos, otros colores o medidas, o lo que quieras contar.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <ul className="flex flex-col gap-4">
          {canales.map(({ href, titulo, texto, Icono, clase }) => (
            <li key={titulo}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${clase}`}
              >
                <Icono className="size-8 shrink-0" />
                <span>
                  <span className="block font-display text-xl font-bold">{titulo}</span>
                  <span className="block opacity-85">{texto}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <section className="tarjeta p-6 sm:p-8" aria-labelledby="titulo-form">
          <h2 id="titulo-form" className="text-2xl font-extrabold">
            Dejame un mensaje
          </h2>
          {estado === "enviado" ? (
            <div role="status" className="mt-6 rounded-xl bg-vidrio/10 p-6">
              <p className="font-display text-xl font-bold text-vidrio">
                ¡Gracias! Mensaje enviado.
              </p>
              <p className="mt-2 text-tinta-suave">Te respondo lo antes posible.</p>
              <button type="button" className="mt-4 enlace" onClick={() => setEstado("listo")}>
                Enviar otro mensaje
              </button>
            </div>
          ) : (
            <form onSubmit={enviar} noValidate className="relative mt-6 space-y-5">
              {errorGeneral && <MensajeError error={errorGeneral} />}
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
                label="Teléfono o email"
                name="contacto"
                autoComplete="email"
                required
                ayuda="Para poder responderte."
                value={datos.contacto}
                onChange={(e) => cambiar("contacto")(e.target.value)}
                error={errores.contacto}
              />
              <Campo
                label="Mensaje"
                name="mensaje"
                multilinea
                required
                rows={5}
                value={datos.mensaje}
                onChange={(e) => cambiar("mensaje")(e.target.value)}
                error={errores.mensaje}
              />
              <Honeypot valor={datos.website} onChange={cambiar("website")} />
              <Turnstile siteKey={config?.turnstileSiteKey ?? ""} onToken={cambiarTurnstile} />
              <button
                type="submit"
                className="boton-primario w-full"
                disabled={estado === "enviando"}
              >
                {estado === "enviando" ? "Enviando…" : "Enviar mensaje"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
