import { useCallback, useEffect, useState } from "react";

interface Resultado<T> {
  clave: string;
  data: T | null;
  error: Error | null;
}

/**
 * Carga datos de la API cuando cambian `deps`.
 * Mientras recarga, `data` conserva el último valor (para no hacer parpadear la pantalla).
 */
export function useApi<T>(cargar: () => Promise<T>, deps: readonly unknown[]) {
  const [recargas, setRecargas] = useState(0);
  const clave = JSON.stringify([deps, recargas]);
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);

  useEffect(() => {
    let vigente = true;
    cargar().then(
      (data) => {
        if (vigente) setResultado({ clave, data, error: null });
      },
      (error: Error) => {
        if (vigente) setResultado((previo) => ({ clave, data: previo?.data ?? null, error }));
      },
    );
    return () => {
      vigente = false;
    };
    // `cargar` cambia en cada render; la clave resume sus dependencias.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const recargar = useCallback(() => setRecargas((n) => n + 1), []);

  /** Cambia los datos en memoria sin volver a pedirlos (por ejemplo, tras guardar). */
  const actualizar = useCallback(
    (fn: (actual: T) => T) =>
      setResultado((previo) =>
        previo?.data != null ? { ...previo, data: fn(previo.data) } : previo,
      ),
    [],
  );

  const alDia = resultado?.clave === clave;
  return {
    data: resultado?.data ?? null,
    error: alDia ? resultado.error : null,
    cargando: !alDia,
    recargar,
    actualizar,
  };
}
