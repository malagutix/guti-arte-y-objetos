import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Cargando, MensajeError } from "../../components/Estados";
import { useSeo } from "../../hooks/useSeo";
import { api, ApiError } from "../../lib/api";

const NAV = [
  { a: "/admin/pedidos", texto: "Pedidos" },
  { a: "/admin/obras", texto: "Obras" },
  { a: "/admin/consultas", texto: "Consultas" },
];

export default function AdminLayout() {
  useSeo("Panel", null, true);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sesion, setSesion] = useState<"verificando" | "ok" | Error>("verificando");

  useEffect(() => {
    let vigente = true;
    api.admin.me().then(
      () => vigente && setSesion("ok"),
      (error: Error) => {
        if (!vigente) return;
        if (error instanceof ApiError && error.status === 401) {
          navigate(`/admin/login?volver=${encodeURIComponent(pathname)}`, { replace: true });
        } else {
          setSesion(error);
        }
      },
    );
    return () => {
      vigente = false;
    };
    // Solo al entrar al panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function salir() {
    await api.admin.logout().catch(() => {});
    navigate("/admin/login", { replace: true });
  }

  if (sesion === "verificando") return <Cargando texto="Verificando la sesión…" />;
  if (sesion instanceof Error) {
    return (
      <div className="contenedor py-16">
        <MensajeError error={sesion} reintentar={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 bg-tinta text-papel">
        <div className="contenedor flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
          <Link to="/admin" className="font-display text-xl font-extrabold">
            Guti<span className="text-oxido">.</span>{" "}
            <span className="font-mono text-xs font-normal tracking-widest text-papel/60 uppercase">
              admin
            </span>
          </Link>
          <nav
            aria-label="Panel"
            className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto"
          >
            {NAV.map((n) => (
              <NavLink
                key={n.a}
                to={n.a}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
                    isActive || (n.a === "/admin/pedidos" && pathname === "/admin")
                      ? "bg-papel text-tinta"
                      : "text-papel/80 hover:bg-papel/10"
                  }`
                }
              >
                {n.texto}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-sm">
            <a href="/" target="_blank" rel="noopener" className="text-papel/80 hover:text-papel">
              Ver sitio ↗
            </a>
            <button type="button" onClick={salir} className="text-papel/80 hover:text-papel">
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="contenedor py-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
