import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import {
  CATEGORIAS_OBRA,
  ESTADOS_OBRA,
  ETIQUETA_CATEGORIA_OBRA,
  ETIQUETA_ESTADO_OBRA,
  type CategoriaObra,
  type EstadoObra,
} from "@shared/constantes";
import { erroresPorCampo, obraInputSchema, type ObraInput } from "@shared/schemas";
import type { Medio, Obra } from "@shared/tipos";
import { Campo } from "../../components/Campo";
import { Cargando, MensajeError } from "../../components/Estados";
import { useApi } from "../../hooks/useApi";
import { api } from "../../lib/api";
import { MediosEditor } from "./MediosEditor";

interface Valores {
  titulo: string;
  slug: string;
  descripcion: string;
  materiales: string;
  medidas: string;
  anio: string;
  categoria: CategoriaObra;
  precio: string;
  estado: EstadoObra;
  destacada: boolean;
  orden: string;
}

function valoresIniciales(obra: Obra | null): Valores {
  return {
    titulo: obra?.titulo ?? "",
    slug: obra?.slug ?? "",
    descripcion: obra?.descripcion ?? "",
    materiales: obra?.materiales ?? "",
    medidas: obra?.medidas ?? "",
    anio: obra?.anio ? String(obra.anio) : String(new Date().getFullYear()),
    categoria: obra?.categoria ?? "piezas-unicas",
    precio: obra?.precio != null ? String(obra.precio) : "",
    estado: obra?.estado ?? "disponible",
    destacada: obra?.destacada ?? false,
    orden: String(obra?.orden ?? 0),
  };
}

function aInput(v: Valores): ObraInput {
  const precio = v.precio.replace(/[^\d]/g, "");
  return {
    titulo: v.titulo,
    slug: v.slug,
    descripcion: v.descripcion,
    materiales: v.materiales,
    medidas: v.medidas,
    anio: v.anio.trim() ? Number(v.anio) : null,
    categoria: v.categoria,
    precio: precio ? Number(precio) : null,
    estado: v.estado,
    destacada: v.destacada,
    orden: Number(v.orden) || 0,
  };
}

const claseOpcion = (activa: boolean) =>
  `cursor-pointer rounded-full border-2 px-4 py-2 text-sm font-semibold transition has-focus-visible:outline-2 has-focus-visible:outline-oxido ${
    activa ? "border-tinta bg-tinta text-papel" : "border-tinta/15 bg-white hover:border-tinta/40"
  }`;

function Formulario({ obra }: { obra: Obra | null }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [valores, setValores] = useState(() => valoresIniciales(obra));
  const [medios, setMedios] = useState<Medio[]>(obra?.medios ?? []);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(
    (state as { aviso?: string } | null)?.aviso ?? null,
  );
  const [guardando, setGuardando] = useState(false);

  const set = <K extends keyof Valores>(campo: K, valor: Valores[K]) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setAviso(null);
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  };
  const texto = (campo: keyof Valores) => ({
    value: valores[campo] as string,
    onChange: (e: { target: { value: string } }) => set(campo, e.target.value),
    error: errores[campo],
  });

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const datos = aInput(valores);
    const validacion = obraInputSchema.safeParse(datos);
    if (!validacion.success) {
      setErrores(erroresPorCampo(validacion.error));
      return;
    }
    setGuardando(true);
    try {
      if (obra) {
        const actualizada = await api.admin.editarObra(obra.id, datos);
        setValores(valoresIniciales(actualizada));
        setAviso("Cambios guardados.");
      } else {
        const nueva = await api.admin.crearObra(datos);
        navigate(`/admin/obras/${nueva.id}`, {
          replace: true,
          state: { aviso: "Obra creada. Ahora subí sus fotos." },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (
      !obra ||
      !window.confirm(`¿Borrar «${obra.titulo}» y todas sus fotos? No se puede deshacer.`)
    ) {
      return;
    }
    try {
      await api.admin.borrarObra(obra.id);
      navigate("/admin/obras", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo borrar.");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/obras" className="text-sm text-tinta-suave hover:text-oxido-oscuro">
            ← Obras
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold">{obra ? obra.titulo : "Nueva obra"}</h1>
        </div>
        {obra && obra.estado !== "oculta" && (
          <a href={`/obras/${obra.slug}`} target="_blank" rel="noopener" className="text-sm enlace">
            Ver en el sitio ↗
          </a>
        )}
      </div>

      {aviso && (
        <p
          role="status"
          className="mt-6 rounded-xl bg-vidrio/10 px-4 py-3 font-semibold text-vidrio"
        >
          {aviso}
        </p>
      )}
      {error && (
        <div className="mt-6">
          <MensajeError error={error} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <form onSubmit={guardar} noValidate className="space-y-5 tarjeta p-5 sm:p-6">
          <Campo label="Título" required {...texto("titulo")} />
          <Campo
            label="Descripción"
            multilinea
            rows={5}
            opcional
            ayuda="Dejá una línea en blanco para separar párrafos."
            {...texto("descripcion")}
          />
          <Campo
            label="Materiales reciclados"
            opcional
            placeholder="Latas, frasco de vidrio, cable textil…"
            {...texto("materiales")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo label="Medidas" opcional placeholder="40 x 30 x 10 cm" {...texto("medidas")} />
            <Campo label="Año" inputMode="numeric" opcional {...texto("anio")} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              label="Precio (ARS)"
              inputMode="numeric"
              opcional
              placeholder="25000"
              ayuda="Vacío = «Consultar precio»."
              {...texto("precio")}
            />
          </div>

          <fieldset>
            <legend className="campo-label">Sección</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS_OBRA.map((categoria) => (
                <label key={categoria} className={claseOpcion(valores.categoria === categoria)}>
                  <input
                    type="radio"
                    name="categoria"
                    value={categoria}
                    checked={valores.categoria === categoria}
                    onChange={() => set("categoria", categoria)}
                    className="sr-only"
                  />
                  {ETIQUETA_CATEGORIA_OBRA[categoria]}
                </label>
              ))}
            </div>
            {errores.categoria && <p className="campo-error">{errores.categoria}</p>}
          </fieldset>

          <fieldset>
            <legend className="campo-label">Estado</legend>
            <div className="flex flex-wrap gap-2">
              {ESTADOS_OBRA.map((estado) => (
                <label key={estado} className={claseOpcion(valores.estado === estado)}>
                  <input
                    type="radio"
                    name="estado"
                    value={estado}
                    checked={valores.estado === estado}
                    onChange={() => set("estado", estado)}
                    className="sr-only"
                  />
                  {ETIQUETA_ESTADO_OBRA[estado]}
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-sm text-tinta-suave">
              Las obras «Ocultas» no se ven en el sitio. Solo las «Disponibles» se pueden pedir.
            </p>
          </fieldset>

          <label className="flex items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={valores.destacada}
              onChange={(e) => set("destacada", e.target.checked)}
              className="size-5 accent-oxido"
            />
            Destacada (aparece en el inicio)
          </label>

          <details className="rounded-xl bg-papel p-4">
            <summary className="cursor-pointer font-semibold">Opciones avanzadas</summary>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Campo
                label="Orden"
                inputMode="numeric"
                ayuda="Número más chico = aparece antes."
                {...texto("orden")}
              />
              <Campo
                label="Dirección (slug)"
                opcional
                ayuda="Se arma sola a partir del título."
                {...texto("slug")}
              />
            </div>
          </details>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button type="submit" className="boton-primario" disabled={guardando}>
              {guardando ? "Guardando…" : obra ? "Guardar cambios" : "Crear obra"}
            </button>
            {obra && (
              <button
                type="button"
                onClick={borrar}
                className="rounded-full px-4 py-2 font-semibold text-oxido-oscuro hover:bg-oxido/10"
              >
                Borrar obra
              </button>
            )}
          </div>
        </form>

        {obra ? (
          <MediosEditor obraId={obra.id} medios={medios} onCambio={setMedios} />
        ) : (
          <p className="rounded-2xl border-2 border-dashed border-tinta/15 p-6 text-tinta-suave">
            Primero creá la obra; después vas a poder subir sus fotos y videos.
          </p>
        )}
      </div>
    </>
  );
}

export default function ObraForm() {
  const { id } = useParams();
  const idNumero = id ? Number(id) : null;
  const obra = useApi(
    () => (idNumero ? api.admin.obra(idNumero) : Promise.resolve(null)),
    [idNumero],
  );

  if (obra.error) return <MensajeError error={obra.error} reintentar={obra.recargar} />;
  if (obra.cargando) return <Cargando />;
  return <Formulario key={idNumero ?? "nueva"} obra={obra.data} />;
}
