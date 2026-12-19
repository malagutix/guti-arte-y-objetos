import { useState } from "react";
import { Link, useParams } from "react-router";
import { ETIQUETA_CATEGORIA_OBRA } from "@shared/constantes";
import { formatPrecio } from "@shared/formato";
import type { Medio, Obra } from "@shared/tipos";
import { mensajeConsultaObra, urlWhatsapp } from "@shared/whatsapp";
import { Cargando, MensajeError } from "../components/Estados";
import { EstadoSello } from "../components/EstadoSello";
import { IconoBolsa, IconoWhatsapp } from "../components/Iconos";
import { Imagen } from "../components/Imagen";
import { useApi } from "../hooks/useApi";
import { useCarrito } from "../hooks/useCarrito";
import { useConfig } from "../hooks/useConfig";
import { useSeo } from "../hooks/useSeo";
import { api, ApiError } from "../lib/api";
import NoEncontrada from "./NoEncontrada";

function MedioGrande({ medio, titulo }: { medio: Medio | undefined; titulo: string }) {
  if (!medio)
    return <Imagen medio={null} alt={titulo} className="aspect-[4/5] w-full rounded-lg" />;
  if (medio.tipo === "video") {
    return (
      <video
        key={medio.id}
        src={medio.url}
        poster={medio.urlMini ?? undefined}
        controls
        playsInline
        preload="metadata"
        className="aspect-[4/5] w-full rounded-lg bg-tinta object-contain"
        aria-label={medio.alt ?? `Video de ${titulo}`}
      />
    );
  }
  return (
    <Imagen
      key={medio.id}
      medio={medio}
      alt={titulo}
      prioridad
      sizes="(min-width: 1024px) 600px, 100vw"
      className="aspect-[4/5] w-full rounded-lg bg-papel-oscuro object-cover"
    />
  );
}

function Galeria({ obra }: { obra: Obra }) {
  const [actual, setActual] = useState(0);
  const medios = obra.medios;
  return (
    <div>
      <MedioGrande medio={medios[actual]} titulo={obra.titulo} />
      {medios.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Fotos y videos de la obra">
          {medios.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setActual(i)}
                aria-label={`Ver ${m.tipo === "video" ? "video" : "foto"} ${i + 1} de ${medios.length}`}
                aria-current={i === actual}
                className={`relative block w-full overflow-hidden rounded-md ring-offset-2 ring-offset-papel transition ${
                  i === actual ? "ring-2 ring-oxido" : "opacity-70 hover:opacity-100"
                }`}
              >
                {m.tipo === "video" ? (
                  <video
                    src={m.url}
                    poster={m.urlMini ?? undefined}
                    muted
                    preload="metadata"
                    className="aspect-square w-full bg-tinta object-cover"
                    aria-hidden="true"
                  />
                ) : (
                  <Imagen
                    medio={m}
                    alt=""
                    sizes="120px"
                    className="aspect-square w-full object-cover"
                  />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Acciones({ obra }: { obra: Obra }) {
  const carrito = useCarrito();
  const config = useConfig();
  const enPedido = carrito.tiene(obra.id);

  const consulta = config
    ? urlWhatsapp(
        config.whatsappNumber,
        mensajeConsultaObra(obra.titulo, `${window.location.origin}/obras/${obra.slug}`),
      )
    : null;

  return (
    <div className="mt-8 flex flex-col gap-3">
      {obra.estado === "disponible" &&
        (enPedido ? (
          <Link to="/pedido" className="boton-primario">
            <IconoBolsa className="size-5" /> Ya está en tu pedido · Ver pedido
          </Link>
        ) : (
          <button
            type="button"
            className="boton-primario"
            onClick={() =>
              carrito.agregar({
                id: obra.id,
                slug: obra.slug,
                titulo: obra.titulo,
                precio: obra.precio,
                imagen: obra.imagen?.urlMini ?? obra.imagen?.url ?? null,
              })
            }
          >
            <IconoBolsa className="size-5" /> Agregar al pedido
          </button>
        ))}
      {consulta && (
        <a href={consulta} target="_blank" rel="noopener noreferrer" className="boton-whatsapp">
          <IconoWhatsapp className="size-5" />
          {obra.estado === "disponible"
            ? "Consultar por WhatsApp"
            : "Preguntar por una obra parecida"}
        </a>
      )}
      <p className="sr-only" aria-live="polite">
        {enPedido ? `${obra.titulo} está en tu pedido.` : ""}
      </p>
    </div>
  );
}

export default function ObraDetalle() {
  const { slug = "" } = useParams();
  const { data: obra, error, cargando, recargar } = useApi(() => api.obra(slug), [slug]);
  useSeo(obra?.titulo ?? (cargando ? "Obra" : null), obra?.descripcion);

  if (error instanceof ApiError && error.status === 404) return <NoEncontrada />;

  return (
    <div className="contenedor pt-6 sm:pt-10">
      <nav aria-label="Ruta" className="mb-6 text-sm text-tinta-suave">
        {obra?.categoria ? (
          <Link to={`/${obra.categoria}`} className="hover:text-oxido-oscuro">
            ← {ETIQUETA_CATEGORIA_OBRA[obra.categoria]}
          </Link>
        ) : (
          <Link to="/obras" className="hover:text-oxido-oscuro">
            ← Todas las obras
          </Link>
        )}
      </nav>

      {error ? (
        <MensajeError error={error} reintentar={recargar} />
      ) : !obra || obra.slug !== slug ? (
        <Cargando texto="Cargando la obra…" />
      ) : (
        <article className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <Galeria key={obra.id} obra={obra} />

          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-wrap items-center gap-3">
              {obra.categoria && (
                <Link to={`/${obra.categoria}`} className="cinta hover:bg-papel-oscuro">
                  {ETIQUETA_CATEGORIA_OBRA[obra.categoria]}
                </Link>
              )}
              <EstadoSello estado={obra.estado} />
            </div>
            <h1 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
              {obra.titulo}
            </h1>
            {obra.estado !== "vendida" && (
              <p className="mt-4 font-display text-3xl font-bold tabular-nums">
                {formatPrecio(obra.precio)}
              </p>
            )}
            {obra.estado === "reservada" && (
              <p className="mt-3 text-tinta-suave">
                Esta obra está reservada. Si se libera, va a volver a estar disponible.
              </p>
            )}

            {obra.descripcion && (
              <div className="mt-6 space-y-4 text-lg leading-relaxed text-tinta-suave">
                {obra.descripcion.split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}

            <dl className="mt-8 divide-y divide-tinta/10 border-y border-tinta/10">
              {[
                ["Materiales", obra.materiales],
                ["Medidas", obra.medidas],
                ["Año", obra.anio],
              ]
                .filter(([, valor]) => valor)
                .map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="grid grid-cols-[7rem_1fr] gap-4 py-3">
                    <dt className="font-mono text-xs tracking-widest text-tinta-suave uppercase">
                      {etiqueta}
                    </dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
            </dl>

            <Acciones obra={obra} />
          </div>
        </article>
      )}
    </div>
  );
}
