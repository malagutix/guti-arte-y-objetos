import { Link } from "react-router";
import { useSeo } from "../hooks/useSeo";

export default function NoEncontrada() {
  useSeo("Página no encontrada", null, true);
  return (
    <div className="contenedor flex flex-col items-center py-24 text-center">
      <p className="sello border-oxido text-oxido-oscuro">Error 404</p>
      <h1 className="mt-8 text-4xl font-extrabold sm:text-5xl">Esta página se la llevó la marea</h1>
      <p className="mt-4 max-w-md text-lg text-tinta-suave">
        No encontramos lo que buscabas. Puede que la obra ya no esté publicada o que el link tenga
        un error.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/obras" className="boton-primario">
          Ver las obras
        </Link>
        <Link to="/" className="boton-secundario">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
