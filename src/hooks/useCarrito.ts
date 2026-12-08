import { createContext, useContext } from "react";

/** Lo que se guarda de cada obra en el carrito (localStorage). */
export interface ItemCarrito {
  id: number;
  slug: string;
  titulo: string;
  precio: number | null;
  imagen: string | null;
}

export interface Carrito {
  items: ItemCarrito[];
  agregar: (item: ItemCarrito) => void;
  quitar: (id: number) => void;
  quitarVarios: (ids: number[]) => void;
  vaciar: () => void;
  tiene: (id: number) => boolean;
}

export const CarritoContext = createContext<Carrito | null>(null);

export function useCarrito(): Carrito {
  const carrito = useContext(CarritoContext);
  if (!carrito) throw new Error("useCarrito tiene que usarse dentro de <CarritoProvider>");
  return carrito;
}
