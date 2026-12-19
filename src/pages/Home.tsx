import { Link } from "react-router";
import { CATEGORIAS_OBRA, ETIQUETA_CATEGORIA_OBRA } from "@shared/constantes";
import type { ObraResumen } from "@shared/tipos";
import { urlWhatsapp } from "@shared/whatsapp";
import { GrillaCargando, MensajeError } from "../components/Estados";
import { Garabato, IconoFlecha, IconoWhatsapp } from "../components/Iconos";
import { Imagen } from "../components/Imagen";
import { ObraCard } from "../components/ObraCard";
import { sitio } from "../content/sitio";
import { useApi } from "../hooks/useApi";
import { useConfig } from "../hooks/useConfig";
import { useSeo } from "../hooks/useSeo";
import { api } from "../lib/api";

// Posiciones de las fotos "pegadas" del collage del inicio.
const COLLAGE = [
  "left-[4%] top-[6%] w-[52%] -rotate-[4deg] z-10",
  "right-[2%] top-0 w-[46%] rotate-[3deg] z-20",
  "left-[24%] bottom-0 w-[50%] rotate-[1.5deg] z-30",
];

function Collage({ obras }: { obras: ObraResumen[] }) {
  const fotos = obras.filter((o) => o.imagen).slice(0, 3);
  if (fotos.length === 0) return null;
  return (
    <div
      className="relative mx-auto aspect-[1/1.05] w-full max-w-md lg:max-w-none"
      aria-hidden="true"
    >
      {fotos.map((obra, i) => (
        <Link
          key={obra.id}
          to={`/obras/${obra.slug}`}
          tabIndex={-1}
          className={`absolute bg-white p-2 pb-8 shadow-[0_10px_30px_-10px_rgba(29,26,22,0.45)] transition duration-500 ease-suave hover:z-40 hover:rotate-0 sm:p-3 sm:pb-10 ${COLLAGE[i]} animar-aparecer`}
          style={{ animationDelay: `${150 + i * 120}ms` }}
        >
          <span className="tira -top-3 left-1/2 -translate-x-1/2 -rotate-3" />
          <Imagen
            medio={obra.imagen}
            alt=""
            sizes="(min-width: 1024px) 280px, 45vw"
            prioridad
            className="aspect-[4/5] w-full object-cover"
          />
          <span className="absolute bottom-2 left-3 font-mono text-[0.65rem] tracking-widest text-tinta-suave uppercase sm:bottom-3">
            {obra.titulo}
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Las dos puertas de la tienda, cada una con la foto de una de sus obras. */
function Secciones({ obras }: { obras?: ObraResumen[] | null }) {
  return (
    <section className="contenedor py-12" aria-labelledby="titulo-secciones">
      <h2 id="titulo-secciones" className="sr-only">
        Secciones de la tienda
      </h2>
      <div className="grid gap-6 sm:grid-cols-2">
        {CATEGORIAS_OBRA.map((categoria) => {
          const portada = obras?.find((o) => o.categoria === categoria && o.imagen);
          return (
            <Link
              key={categoria}
              to={`/${categoria}`}
              className="group relative block overflow-hidden rounded-2xl bg-vidrio text-papel focus-visible:outline-offset-4"
            >
              {portada && (
                <Imagen
                  medio={portada.imagen}
                  alt=""
                  sizes="(min-width: 640px) 50vw, 92vw"
                  className="aspect-[4/3] w-full object-cover opacity-90 transition duration-500 ease-suave group-hover:scale-[1.03]"
                />
              )}
              {!portada && <div className="aspect-[4/3] w-full" />}
              <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-tinta/85 via-tinta/25 to-transparent p-6 sm:p-8">
                <h3 className="text-3xl font-extrabold sm:text-4xl">
                  {ETIQUETA_CATEGORIA_OBRA[categoria]}
                </h3>
                <p className="mt-2 max-w-sm text-papel/85">{sitio.secciones[categoria].texto}</p>
                <span className="mt-4 inline-flex items-center gap-2 font-semibold">
                  Ver la sección{" "}
                  <IconoFlecha className="size-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function Home() {
  useSeo(null);
  const config = useConfig();
  const destacadas = useApi(() => api.obras({ destacada: true }), []);
  const todas = useApi(() => api.obras(), []);

  return (
    <>
      {/* Hero */}
      <section className="contenedor grid items-center gap-12 pt-10 pb-16 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20">
        <div className="animar-aparecer">
          <p className="cinta">{sitio.inicio.bajada}</p>
          <h1 className="mt-6 text-[2.75rem] leading-[0.95] font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            {sitio.inicio.titulo[0]}
            <br />
            {sitio.inicio.titulo[1]}{" "}
            <span className="relative inline-block text-oxido">
              {sitio.inicio.titulo[2]}
              <Garabato className="absolute -bottom-2 left-0 h-3 w-full text-turquesa" />
            </span>
          </h1>
          <p className="mt-7 max-w-lg text-lg text-tinta-suave">{sitio.inicio.texto}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/obras" className="boton-primario">
              Ver las obras <IconoFlecha className="size-5" />
            </Link>
            {config && (
              <a
                href={urlWhatsapp(
                  config.whatsappNumber,
                  "¡Hola Guti! Vi tu web y quería consultarte.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="boton-secundario"
              >
                <IconoWhatsapp className="size-5" /> Escribime
              </a>
            )}
          </div>
        </div>
        {destacadas.data && <Collage obras={destacadas.data} />}
      </section>

      <Secciones obras={todas.data} />

      {/* Destacadas */}
      <section className="contenedor py-12" aria-labelledby="titulo-destacadas">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="titulo-destacadas" className="text-3xl font-extrabold sm:text-4xl">
            Obras destacadas
          </h2>
          <Link to="/obras" className="hidden shrink-0 enlace sm:inline">
            Ver todas
          </Link>
        </div>
        {destacadas.error ? (
          <MensajeError error={destacadas.error} reintentar={destacadas.recargar} />
        ) : !destacadas.data ? (
          <GrillaCargando cantidad={3} />
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {destacadas.data.slice(0, 6).map((obra) => (
              <ObraCard key={obra.id} obra={obra} />
            ))}
          </div>
        )}
        <Link to="/obras" className="mt-10 boton-secundario w-full sm:hidden">
          Ver todas las obras
        </Link>
      </section>

      {/* Cómo pedir */}
      <section className="mt-12 bg-vidrio py-16 text-papel sm:py-20" aria-labelledby="titulo-como">
        <div className="contenedor">
          <h2 id="titulo-como" className="text-3xl font-extrabold sm:text-4xl">
            ¿Cómo pedir una obra?
          </h2>
          <p className="mt-3 max-w-xl text-papel/80">
            No hace falta pagar en la web: armás tu pedido y lo terminamos de hablar por WhatsApp.
          </p>
          <ol className="mt-10 grid gap-8 sm:grid-cols-3">
            {sitio.comoPedir.map((paso, i) => (
              <li key={paso.titulo} className="border-t-2 border-papel/25 pt-5">
                <span className="font-display text-5xl font-extrabold text-turquesa">{i + 1}</span>
                <h3 className="mt-2 text-xl font-bold">{paso.titulo}</h3>
                <p className="mt-2 text-papel/80">{paso.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Sobre */}
      <section className="contenedor grid items-center gap-10 py-20 md:grid-cols-2">
        <div className="relative mx-auto w-full max-w-sm">
          <img
            src="/img/taller-general.webp"
            alt="El taller de Guti: mesas de trabajo y herramientas frente a ventanales al jardín"
            width={720}
            height={900}
            loading="lazy"
            className="aspect-[4/5] w-full rotate-[-2deg] bg-white object-cover p-3 pb-10 shadow-[0_10px_30px_-10px_rgba(29,26,22,0.45)]"
          />
          <span className="tira -top-3 left-8 rotate-[-8deg]" />
        </div>
        <div>
          <p className="cinta">El artista</p>
          <h2 className="mt-5 text-3xl font-extrabold sm:text-4xl">{sitio.sobre.titulo}</h2>
          <p className="mt-5 text-lg text-tinta-suave">{sitio.sobre.parrafos[0]}</p>
          <Link to="/sobre" className="mt-6 inline-flex items-center gap-2 enlace">
            Conocé el proceso <IconoFlecha className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
