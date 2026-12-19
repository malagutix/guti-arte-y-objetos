const LADO_PORTADA = 640;

function aBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rechazar) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolver(blob);
        else rechazar(new Error("No se pudo crear la vista previa del video."));
      },
      "image/webp",
      0.82,
    );
  });
}

/** Extrae el primer frame de un MP4 y lo convierte en una portada WebP. */
export async function prepararPortadaVideo(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  try {
    await new Promise<void>((resolver, rechazar) => {
      video.onloadeddata = () => resolver();
      video.onerror = () => rechazar(new Error("No se pudo leer el video."));
      video.src = url;
    });

    const escala = Math.min(1, LADO_PORTADA / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * escala);
    canvas.height = Math.round(video.videoHeight * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tu navegador no permite crear vistas previas.");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await aBlob(canvas);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
