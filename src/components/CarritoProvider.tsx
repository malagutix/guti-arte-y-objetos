import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { MAX_OBRAS_POR_PEDIDO } from "@shared/constantes";
import { CarritoContext, type Carrito, type ItemCarrito } from "../hooks/useCarrito";

const CLAVE = "guti:carrito:v1";

function leer(): ItemCarrito[] {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    return Array.isArray(guardado)
      ? guardado.filter((i) => typeof i?.id === "number" && typeof i?.titulo === "string")
      : [];
  } catch {
    return [];
  }
}

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>(leer);

  // Guarda cada cambio en localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {
      // Modo privado o sin espacio: el carrito sigue funcionando en memoria.
    }
  }, [items]);

  // Sincroniza entre pestañas abiertas.
  useEffect(() => {
    const alCambiar = (e: StorageEvent) => {
      if (e.key === CLAVE) setItems(leer());
    };
    window.addEventListener("storage", alCambiar);
    return () => window.removeEventListener("storage", alCambiar);
  }, []);

  const agregar = useCallback((item: ItemCarrito) => {
    setItems((actual) =>
      actual.some((i) => i.id === item.id) || actual.length >= MAX_OBRAS_POR_PEDIDO
        ? actual
        : [...actual, item],
    );
  }, []);
  const quitar = useCallback((id: number) => setItems((a) => a.filter((i) => i.id !== id)), []);
  const quitarVarios = useCallback(
    (ids: number[]) => setItems((a) => a.filter((i) => !ids.includes(i.id))),
    [],
  );
  const vaciar = useCallback(() => setItems([]), []);

  const valor = useMemo<Carrito>(
    () => ({
      items,
      agregar,
      quitar,
      quitarVarios,
      vaciar,
      tiene: (id) => items.some((i) => i.id === id),
    }),
    [items, agregar, quitar, quitarVarios, vaciar],
  );

  return <CarritoContext value={valor}>{children}</CarritoContext>;
}
