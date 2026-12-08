import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import NoEncontrada from "./NoEncontrada";

/** Se muestra si una página explota o si falla la carga de una parte del sitio. */
export default function ErrorPagina() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NoEncontrada />;
  console.error(error);

  return (
    <div className="contenedor flex min-h-dvh flex-col items-center justify-center py-24 text-center">
      <h1 className="text-4xl font-extrabold">Algo salió mal</h1>
      <p className="mt-4 max-w-md text-lg text-tinta-suave">
        Tuvimos un problema al mostrar esta página. Probá recargarla; si sigue fallando, escribinos
        por WhatsApp.
      </p>
      <div className="mt-8 flex gap-3">
        <button type="button" className="boton-primario" onClick={() => window.location.reload()}>
          Recargar
        </button>
        <Link to="/" className="boton-secundario" reloadDocument>
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
