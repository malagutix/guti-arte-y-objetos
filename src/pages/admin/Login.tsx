import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Campo } from "../../components/Campo";
import { useSeo } from "../../hooks/useSeo";
import { api } from "../../lib/api";

export default function Login() {
  useSeo("Ingresar", null, true);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (!password) {
      setError("Ingresá la contraseña.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await api.admin.login(password);
      const volver = params.get("volver");
      navigate(volver?.startsWith("/admin") ? volver : "/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <form onSubmit={entrar} noValidate className="w-full max-w-sm tarjeta p-8">
        <p className="font-display text-3xl font-extrabold">
          Guti<span className="text-oxido">.</span>
        </p>
        <h1 className="mt-1 text-lg font-semibold text-tinta-suave">Panel de administración</h1>
        <div className="mt-8">
          <Campo
            label="Contraseña"
            type="password"
            name="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error ?? undefined}
          />
        </div>
        <button type="submit" className="mt-6 boton-primario w-full" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
