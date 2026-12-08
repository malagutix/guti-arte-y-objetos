// Prepara las fotos en el navegador antes de subirlas: las achica y las pasa a WebP.
// Así R2 guarda archivos livianos y el sitio carga rápido en el celular, sin servicios pagos.

const LADO_PRINCIPAL = 1600;
const LADO_MINI = 640;

export interface ImagenPreparada {
  principal: Blob;
  mini: Blob;
  ancho: number;
  alto: number;
}

async function aBlob(canvas: HTMLCanvasElement, calidad: number): Promise<Blob> {
  const intentar = (tipo: string) =>
    new Promise<Blob | null>((resolver) => canvas.toBlob(resolver, tipo, calidad));
  // Algunos navegadores viejos no saben generar WebP y devuelven PNG: en ese caso, JPEG.
  const webp = await intentar("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await intentar("image/jpeg");
  if (!jpeg) throw new Error("No se pudo procesar la imagen.");
  return jpeg;
}

function redimensionar(imagen: ImageBitmap, ladoMax: number) {
  const escala = Math.min(1, ladoMax / Math.max(imagen.width, imagen.height));
  const ancho = Math.round(imagen.width * escala);
  const alto = Math.round(imagen.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no permite procesar imágenes.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagen, 0, 0, ancho, alto);
  return { canvas, ancho, alto };
}

export async function prepararImagen(archivo: File): Promise<ImagenPreparada> {
  let bitmap: ImageBitmap;
  try {
    // Respeta la orientación EXIF de las fotos del celular.
    bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error(
      `No se pudo leer «${archivo.name}». Probá con una foto JPG o PNG (las HEIC del iPhone a veces fallan).`,
    );
  }
  try {
    const grande = redimensionar(bitmap, LADO_PRINCIPAL);
    const chica = redimensionar(bitmap, LADO_MINI);
    return {
      principal: await aBlob(grande.canvas, 0.84),
      mini: await aBlob(chica.canvas, 0.8),
      ancho: grande.ancho,
      alto: grande.alto,
    };
  } finally {
    bitmap.close();
  }
}
