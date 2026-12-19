import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { CATEGORIAS_OBRA } from "@shared/constantes";
import { urlWhatsapp } from "@shared/whatsapp";
import { sitio } from "../content/sitio";
import { useCarrito } from "../hooks/useCarrito";
import { useConfig } from "../hooks/useConfig";
import {
  IconoBolsa,
  IconoCatalogo,
  IconoCerrar,
  IconoInstagram,
  IconoMenu,
  IconoWhatsapp,
} from "./Iconos";

// Las secciones de la tienda (/piezas-unicas...) se eligen dentro de Obras, no en el menú.
const RUTAS_SECCIONES: readonly string[] = CATEGORIAS_OBRA.map((c) => `/${c}`);

const NAV = [
  { a: "/obras", texto: "Obras" },
  { a: "/sobre", texto: "Sobre Guti" },
  { a: "/contacto", texto: "Contacto" },
];

function Logo() {
  return (
    <Link
      to="/"
      className="group inline-flex items-center"
      aria-label="Guti · Arte y Objetos, inicio"
    >
      <img
        src="/logo-guti.png"
        alt=""
        width="298"
        height="291"
        className="h-14 w-auto transition-transform duration-200 ease-suave group-hover:-rotate-2"
      />
    </Link>
  );
}

function BotonPedido() {
  const { items } = useCarrito();
  return (
    <Link
      to="/pedido"
      className="relative inline-flex size-11 items-center justify-center rounded-full transition hover:bg-tinta/5"
      aria-label={`Tu pedido: ${items.length} ${items.length === 1 ? "obra" : "obras"}`}
    >
      <IconoBolsa />
      {items.length > 0 && (
        <span className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-oxido text-[0.7rem] font-bold text-white tabular-nums">
          {items.length}
        </span>
      )}
    </Link>
  );
}

function Header() {
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  const [rutaAnterior, setRutaAnterior] = useState(pathname);

  // Cierra el menú móvil al navegar.
  if (rutaAnterior !== pathname) {
    setRutaAnterior(pathname);
    setAbierto(false);
  }

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [abierto]);

  // "Obras" queda marcado también dentro de una sección.
  const activo = (a: string, isActive: boolean) =>
    isActive || (a === "/obras" && RUTAS_SECCIONES.includes(pathname));
  const claseNav =
    (a: string) =>
    ({ isActive }: { isActive: boolean }) =>
      `relative py-2 font-semibold transition-colors hover:text-oxido-oscuro ${activo(a, isActive) ? "text-oxido-oscuro" : ""}`;

  return (
    <header className="sticky top-0 z-40 border-b border-tinta/10 bg-papel/90 backdrop-blur-md">
      <div className="contenedor flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <NavLink key={n.a} to={n.a} className={claseNav(n.a)}>
              {n.texto}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <BotonPedido />
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-tinta/5 md:hidden"
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setAbierto((a) => !a)}
          >
            {abierto ? <IconoCerrar /> : <IconoMenu />}
          </button>
        </div>
      </div>
      {abierto && (
        <nav
          id="menu-movil"
          aria-label="Principal"
          className="border-t border-tinta/10 bg-papel md:hidden"
        >
          <ul className="contenedor flex flex-col py-3">
            {NAV.map((n) => (
              <li key={n.a}>
                <NavLink
                  to={n.a}
                  className={({ isActive }) =>
                    `block py-3 font-display text-2xl font-bold ${activo(n.a, isActive) ? "text-oxido-oscuro" : ""}`
                  }
                >
                  {n.texto}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const config = useConfig();
  const enlaces = config
    ? [
        { href: urlWhatsapp(config.whatsappNumber), texto: "WhatsApp", Icono: IconoWhatsapp },
        { href: config.catalogoUrl, texto: "Catálogo de WhatsApp", Icono: IconoCatalogo },
        { href: config.instagramUrl, texto: sitio.instagramUsuario, Icono: IconoInstagram },
      ]
    : [];

  return (
    <footer className="mt-24 bg-tinta text-papel">
      <div className="contenedor grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <img
            src="/logo-guti.png"
            alt="Guti · Arte y Objetos"
            width="298"
            height="291"
            className="h-20 w-auto"
          />
          <p className="mt-3 max-w-xs text-papel/75">
            Arte y objetos hechos a mano con materiales reciclados, en {sitio.ciudad}.
          </p>
        </div>
        <nav aria-label="Secciones">
          <p className="font-mono text-xs tracking-[0.2em] text-papel/60 uppercase">Secciones</p>
          <ul className="mt-4 space-y-2">
            {[{ a: "/", texto: "Inicio" }, ...NAV, { a: "/pedido", texto: "Tu pedido" }].map(
              (n) => (
                <li key={n.a}>
                  <Link to={n.a} className="hover:text-carton">
                    {n.texto}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-papel/60 uppercase">Seguime</p>
          <ul className="mt-4 space-y-3">
            {enlaces.map(({ href, texto, Icono }) => (
              <li key={texto}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-carton"
                >
                  <Icono className="size-5" />
                  {texto}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-papel/10">
        <p className="contenedor py-5 text-sm text-papel/55">
          © {new Date().getFullYear()} {sitio.marca}. Cada obra es única.
        </p>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full bg-tinta px-4 py-2 text-papel focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
