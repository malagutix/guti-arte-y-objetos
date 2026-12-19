import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource-variable/figtree";
import "./index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Outlet } from "react-router";
import { RouterProvider } from "react-router/dom";
import { CATEGORIAS_OBRA } from "@shared/constantes";
import { CarritoProvider } from "./components/CarritoProvider";
import { Layout } from "./components/Layout";
import Contacto from "./pages/Contacto";
import ErrorPagina from "./pages/ErrorPagina";
import Home from "./pages/Home";
import NoEncontrada from "./pages/NoEncontrada";
import ObraDetalle from "./pages/ObraDetalle";
import Obras from "./pages/Obras";
import Pedido from "./pages/Pedido";
import Sobre from "./pages/Sobre";

// El panel /admin se descarga solo cuando se entra ahí.
const admin = (cargar: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await cargar()).default,
});

const router = createBrowserRouter([
  {
    element: (
      <CarritoProvider>
        <Outlet />
      </CarritoProvider>
    ),
    errorElement: <ErrorPagina />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Home /> },
          { path: "obras", element: <Obras /> },
          ...CATEGORIAS_OBRA.map((c) => ({ path: c, element: <Obras key={c} categoria={c} /> })),
          { path: "obras/:slug", element: <ObraDetalle /> },
          { path: "pedido", element: <Pedido /> },
          { path: "sobre", element: <Sobre /> },
          { path: "contacto", element: <Contacto /> },
          { path: "*", element: <NoEncontrada /> },
        ],
      },
      { path: "admin/login", lazy: admin(() => import("./pages/admin/Login")) },
      {
        path: "admin",
        lazy: admin(() => import("./pages/admin/AdminLayout")),
        children: [
          { index: true, lazy: admin(() => import("./pages/admin/PedidosAdmin")) },
          { path: "obras", lazy: admin(() => import("./pages/admin/ObrasAdmin")) },
          { path: "obras/nueva", lazy: admin(() => import("./pages/admin/ObraForm")) },
          { path: "obras/:id", lazy: admin(() => import("./pages/admin/ObraForm")) },
          { path: "pedidos", lazy: admin(() => import("./pages/admin/PedidosAdmin")) },
          { path: "consultas", lazy: admin(() => import("./pages/admin/ConsultasAdmin")) },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
