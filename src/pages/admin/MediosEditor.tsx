import { useRef, useState, type ChangeEvent } from "react";
import { MAX_BYTES_VIDEO } from "@shared/constantes";
import type { Medio } from "@shared/tipos";
import { MensajeError } from "../../components/Estados";
import { Imagen } from "../../components/Imagen";
import { api } from "../../lib/api";
import { prepararImagen } from "../../lib/imagenes";
import { prepararPortadaVideo } from "../../lib/videos";

interface Props {
  obraId: number;
  medios: Medio[];
  onCambio: (medios: Medio[]) => void;
}

/** Subida, orden, texto alternativo y borrado de las fotos y videos de una obra. */
export function MediosEditor({ obraId, medios, onCambio }: Props) {
  const [progreso, setProgreso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function subir(e: ChangeEvent<HTMLInputElement>) {
    const archivos = [...(e.target.files ?? [])];
    e.target.value = "";
    if (archivos.length === 0) return;
    setError(null);

    let lista = medios;
    const fallidos: string[] = [];
    for (const [i, archivo] of archivos.entries()) {
      setProgreso(`Subiendo ${i + 1} de ${archivos.length}…`);
      try {
        const form = new FormData();
        if (archivo.type.startsWith("video/")) {
          if (archivo.type !== "video/mp4")
            throw new Error(`«${archivo.name}»: solo se aceptan videos MP4.`);
          if (archivo.size > MAX_BYTES_VIDEO) {
            throw new Error(`«${archivo.name}» pesa más de 50 MB. Probá recortarlo o comprimirlo.`);
          }
          form.append("archivo", archivo);
          const portada = await prepararPortadaVideo(archivo);
          form.append("mini", new File([portada], "portada.webp", { type: portada.type }));
        } else {
          const imagen = await prepararImagen(archivo);
          const extension = imagen.principal.type === "image/webp" ? "webp" : "jpg";
          form.append(
            "archivo",
            new File([imagen.principal], `foto.${extension}`, { type: imagen.principal.type }),
          );
          form.append(
            "mini",
            new File([imagen.mini], `mini.${extension}`, { type: imagen.mini.type }),
          );
          form.append("ancho", String(imagen.ancho));
          form.append("alto", String(imagen.alto));
        }
        const nuevo = await api.admin.subirMedio(obraId, form);
        lista = [...lista, nuevo];
        onCambio(lista);
      } catch (err) {
        fallidos.push(err instanceof Error ? err.message : `No se pudo subir «${archivo.name}».`);
      }
    }
    setProgreso(null);
    if (fallidos.length) setError(fallidos.join(" "));
  }

  async function mover(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion;
    if (destino < 0 || destino >= medios.length) return;
    const nuevo = [...medios];
    [nuevo[indice], nuevo[destino]] = [nuevo[destino], nuevo[indice]];
    onCambio(nuevo);
    try {
      onCambio(
        await api.admin.ordenarMedios(
          obraId,
          nuevo.map((m) => m.id),
        ),
      );
    } catch (err) {
      onCambio(medios);
      setError(err instanceof Error ? err.message : "No se pudo cambiar el orden.");
    }
  }

  async function guardarAlt(medio: Medio, alt: string) {
    if ((medio.alt ?? "") === alt.trim()) return;
    try {
      const actualizado = await api.admin.editarMedio(medio.id, alt);
      onCambio(medios.map((m) => (m.id === medio.id ? actualizado : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la descripción.");
    }
  }

  async function borrar(medio: Medio) {
    if (!window.confirm("¿Borrar este archivo? No se puede deshacer.")) return;
    try {
      await api.admin.borrarMedio(medio.id);
      onCambio(medios.filter((m) => m.id !== medio.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo borrar el archivo.");
    }
  }

  return (
    <section className="tarjeta p-5 sm:p-6" aria-labelledby="titulo-medios">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titulo-medios" className="text-xl font-extrabold">
            Fotos y videos
          </h2>
          <p className="text-sm text-tinta-suave">
            La primera es la portada. Las fotos se achican y optimizan solas al subirlas.
          </p>
        </div>
        <button
          type="button"
          className="boton-primario boton-chico"
          onClick={() => input.current?.click()}
          disabled={progreso !== null}
        >
          {progreso ?? "+ Subir fotos o videos"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*,video/mp4"
          multiple
          hidden
          onChange={subir}
        />
      </div>

      {error && (
        <div className="mt-4">
          <MensajeError error={error} />
        </div>
      )}

      {medios.length === 0 ? (
        <p className="mt-6 rounded-xl border-2 border-dashed border-tinta/15 p-8 text-center text-tinta-suave">
          Todavía no hay fotos. Subí al menos una para que la obra se vea en la galería.
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
          {medios.map((medio, i) => (
            <li key={medio.id} className="rounded-xl border border-tinta/10 bg-papel p-2">
              <div className="relative">
                {medio.tipo === "video" ? (
                  <video
                    src={medio.url}
                    poster={medio.urlMini ?? undefined}
                    muted
                    preload="metadata"
                    className="aspect-square w-full rounded-lg bg-tinta object-cover"
                  />
                ) : (
                  <Imagen
                    medio={medio}
                    alt=""
                    sizes="200px"
                    className="aspect-square w-full rounded-lg object-cover"
                  />
                )}
                {i === 0 && <span className="absolute top-2 left-2 cinta">Portada</span>}
                {medio.tipo === "video" && (
                  <span className="absolute top-2 right-2 cinta">Video</span>
                )}
              </div>
              <label className="mt-2 block">
                <span className="sr-only">Descripción de la imagen {i + 1}</span>
                <input
                  type="text"
                  defaultValue={medio.alt ?? ""}
                  placeholder="Descripción (para accesibilidad)"
                  maxLength={300}
                  onBlur={(e) => guardarAlt(medio, e.target.value)}
                  className="w-full rounded-md border border-tinta/15 bg-white px-2 py-1.5 text-sm"
                />
              </label>
              <div className="mt-2 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    className="size-9 rounded-md border border-tinta/15 bg-white disabled:opacity-30"
                    aria-label="Mover antes"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(i, 1)}
                    disabled={i === medios.length - 1}
                    className="size-9 rounded-md border border-tinta/15 bg-white disabled:opacity-30"
                    aria-label="Mover después"
                  >
                    →
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => borrar(medio)}
                  className="rounded-md px-2 py-1.5 text-sm font-semibold text-oxido-oscuro hover:bg-oxido/10"
                >
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
