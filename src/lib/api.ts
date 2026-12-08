// Cliente fetch tipado para la API del Worker.
import type { EstadoPedido } from "@shared/constantes";
import type { ConsultaInput, ObraInput, PedidoEstadoInput, PedidoInput } from "@shared/schemas";
import type {
  ApiErrorBody,
  Consulta,
  Medio,
  Obra,
  ObraResumen,
  Pedido,
  PedidoCreado,
  SiteConfig,
} from "@shared/tipos";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: ApiErrorBody,
  ) {
    super(body.error);
  }
}

async function pedir<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      ...init,
      credentials: "same-origin",
      headers:
        init.body && !(init.body instanceof FormData)
          ? { "Content-Type": "application/json", ...init.headers }
          : init.headers,
    });
  } catch {
    throw new ApiError(0, { error: "No hay conexión. Revisá tu internet y probá de nuevo." });
  }

  if (respuesta.status === 204) return undefined as T;
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const body: ApiErrorBody =
      cuerpo && typeof cuerpo.error === "string"
        ? cuerpo
        : { error: "Ocurrió un error inesperado. Probá de nuevo en un rato." };
    throw new ApiError(respuesta.status, body);
  }
  return cuerpo as T;
}

const json = (method: string, datos?: unknown): RequestInit => ({
  method,
  body: datos === undefined ? undefined : JSON.stringify(datos),
});

function query(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const texto = q.toString();
  return texto ? `?${texto}` : "";
}

export const api = {
  config: () => pedir<SiteConfig>("/api/config"),
  obras: (filtros: { estado?: string; destacada?: boolean; categoria?: string } = {}) =>
    pedir<ObraResumen[]>(
      `/api/obras${query({
        estado: filtros.estado,
        categoria: filtros.categoria,
        destacada: filtros.destacada === undefined ? undefined : filtros.destacada ? "1" : "0",
      })}`,
    ),
  obra: (slug: string) => pedir<Obra>(`/api/obras/${encodeURIComponent(slug)}`),
  crearPedido: (datos: PedidoInput) => pedir<PedidoCreado>("/api/pedidos", json("POST", datos)),
  crearConsulta: (datos: ConsultaInput) =>
    pedir<{ ok: true }>("/api/consultas", json("POST", datos)),

  admin: {
    login: (password: string) =>
      pedir<{ ok: true }>("/api/admin/login", json("POST", { password })),
    logout: () => pedir<{ ok: true }>("/api/admin/logout", json("POST")),
    me: () => pedir<{ ok: true }>("/api/admin/me"),

    obras: () => pedir<ObraResumen[]>("/api/admin/obras"),
    obra: (id: number) => pedir<Obra>(`/api/admin/obras/${id}`),
    crearObra: (datos: ObraInput) => pedir<Obra>("/api/admin/obras", json("POST", datos)),
    editarObra: (id: number, datos: ObraInput) =>
      pedir<Obra>(`/api/admin/obras/${id}`, json("PUT", datos)),
    borrarObra: (id: number) => pedir<void>(`/api/admin/obras/${id}`, { method: "DELETE" }),

    subirMedio: (obraId: number, form: FormData) =>
      pedir<Medio>(`/api/admin/obras/${obraId}/medios`, { method: "POST", body: form }),
    ordenarMedios: (obraId: number, ids: number[]) =>
      pedir<Medio[]>(`/api/admin/obras/${obraId}/medios/orden`, json("PUT", { ids })),
    editarMedio: (id: number, alt: string) =>
      pedir<Medio>(`/api/admin/medios/${id}`, json("PATCH", { alt })),
    borrarMedio: (id: number) => pedir<void>(`/api/admin/medios/${id}`, { method: "DELETE" }),

    pedidos: (estado?: EstadoPedido) => pedir<Pedido[]>(`/api/admin/pedidos${query({ estado })}`),
    cambiarEstadoPedido: (id: number, datos: PedidoEstadoInput) =>
      pedir<Pedido>(`/api/admin/pedidos/${id}`, json("PATCH", datos)),

    consultas: () => pedir<Consulta[]>("/api/admin/consultas"),
    marcarConsulta: (id: number, leida: boolean) =>
      pedir<Consulta>(`/api/admin/consultas/${id}`, json("PATCH", { leida })),
  },
};
