import { Link } from "react-router";
import { sitio } from "../content/sitio";
import { useSeo } from "../hooks/useSeo";

export default function Sobre() {
  useSeo(
    "Sobre Guti",
    "Conocé a Guti y su taller en Mar del Plata: piezas de vitrofusión, madera y hierro hechas a mano, con el mar como inspiración.",
  );
  return (
    <>
      <section className="contenedor grid gap-12 pt-10 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div>
          <p className="cinta">Sobre el artista</p>
          <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">
            {sitio.sobre.titulo}
          </h1>
          <div className="mt-8 space-y-5 text-lg leading-relaxed text-tinta-suave">
            {sitio.sobre.parrafos.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <img
            src="/img/taller-pared.webp"
            alt="Estantes del taller con frascos, pinturas, botellas de vidrio azul y un faro pintado"
            width={720}
            height={900}
            className="aspect-[4/5] w-full rotate-[2deg] bg-white object-cover p-3 pb-10 shadow-[0_10px_30px_-10px_rgba(29,26,22,0.45)]"
          />
          <span className="tira -top-3 right-10 rotate-[6deg]" />
        </div>
      </section>

      <section className="contenedor mt-20" aria-labelledby="titulo-proceso">
        <h2 id="titulo-proceso" className="text-3xl font-extrabold sm:text-4xl">
          El proceso
        </h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {sitio.sobre.filosofia.map((f, i) => (
            <li key={f.titulo} className="tarjeta p-6">
              <span className="font-mono text-xs tracking-widest text-oxido-oscuro uppercase">
                Paso {i + 1}
              </span>
              <h3 className="mt-2 text-2xl font-extrabold">{f.titulo}</h3>
              <p className="mt-3 text-tinta-suave">{f.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="contenedor mt-20">
        <div className="grid gap-6 sm:grid-cols-2">
          <img
            src="/img/taller-mesa.webp"
            alt="Mesa de trabajo del taller, con cajones, maderas recuperadas y ventanales al jardín"
            width={1200}
            height={900}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-lg object-cover"
          />
          <div className="flex flex-col justify-center rounded-lg bg-oxido p-8 text-white sm:p-10">
            <p className="font-display text-3xl leading-tight font-extrabold">
              ¿Te gusta una pieza en otro color o medida? ¿Querés algo por encargo?
            </p>
            <Link
              to="/contacto"
              className="mt-6 boton self-start bg-papel text-tinta hover:bg-white"
            >
              Escribime
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
