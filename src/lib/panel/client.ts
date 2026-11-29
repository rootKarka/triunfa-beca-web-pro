import { announceContentChange } from '@/lib/live-content';

// Cliente HTTP del panel en el navegador. Habla SOLO con /panel/api (mismo dominio),
// nunca con la API directamente: los tokens están en cookies httpOnly que el navegador envía solo.
export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  // Detalles de validación de la API ({ field: "courses.0.correct", message }) → { campo: mensaje }
  get fieldErrors(): FieldErrors {
    const list = Array.isArray(this.details) ? (this.details as { field?: string; message?: string }[]) : [];
    return Object.fromEntries(list.filter((d) => d.field && d.message).map((d) => [d.field as string, d.message as string]));
  }
}

export type Page<T> = { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } & Record<string, unknown> };

// ── Renovación de sesión: una sola vez aunque fallen varias peticiones a la vez ──
// La API cierra TODAS las sesiones si un refresh token se usa dos veces (posible robo),
// así que se serializa: dentro de la pestaña con una promesa compartida y entre pestañas
// con Web Locks (cuando el navegador lo soporta).
let refreshing: Promise<boolean> | null = null;

async function doRefresh() {
  const response = await fetch('/panel/api/session', { method: 'POST', headers: { 'X-Panel-Request': '1' } });
  return response.ok;
}

function refreshSession() {
  refreshing ??= (async () => {
    try {
      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      return locks ? await locks.request('tb-panel-refresh', doRefresh) : await doRefresh();
    } finally {
      // Se libera un poco después para que las peticiones en vuelo reutilicen el resultado.
      setTimeout(() => (refreshing = null), 1000);
    }
  })();
  return refreshing;
}

function goToLogin() {
  const next = window.location.pathname + window.location.search;
  window.location.assign(`/panel/salir?next=${encodeURIComponent(next)}`);
}

type Options = { method?: string; body?: unknown; query?: Record<string, string | number | boolean | null | undefined> };

function buildUrl(path: string, query?: Options['query']) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return `/panel/api/${path.replace(/^\//, '')}${qs ? `?${qs}` : ''}`;
}

async function send(path: string, { method = 'GET', body, query }: Options, retried = false): Promise<unknown> {
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: {
      Accept: 'application/json',
      ...(method !== 'GET' ? { 'X-Panel-Request': '1' } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;
  const json = (await response.json().catch(() => ({}))) as { error?: { code?: string; message?: string; details?: unknown } };

  if (response.status === 401) {
    if (json.error?.code === 'TOKEN_EXPIRED' && !retried && (await refreshSession())) {
      return send(path, { method, body, query }, true);
    }
    // Al cambiar la contraseña, un 401 significa "contraseña actual incorrecta", no sesión vencida.
    if (path === 'auth/change-password' && json.error?.code !== 'TOKEN_EXPIRED' && json.error?.code !== 'NO_SESSION') {
      throw new ApiError(401, json.error?.code ?? 'UNAUTHORIZED', json.error?.message ?? 'La contraseña actual no es correcta');
    }
    goToLogin();
    throw new ApiError(401, 'SESSION', 'Tu sesión terminó. Vuelve a ingresar.');
  }
  if (!response.ok) {
    const fallback = response.status >= 500 ? 'El servidor tuvo un problema. Intenta de nuevo en un momento.' : 'No se pudo completar la acción.';
    throw new ApiError(response.status, json.error?.code ?? 'ERROR', json.error?.message ?? fallback, json.error?.details);
  }
  // Se guardó contenido de la web: avisa a las pestañas de la web abiertas para que se actualicen solas.
  if (method !== 'GET' && path.startsWith('admin/cms/') && !path.startsWith('admin/cms/media/')) announceContentChange();
  return json;
}

export const api = {
  // Devuelve "data" de la respuesta.
  get: async <T>(path: string, query?: Options['query']) => ((await send(path, { query })) as { data: T }).data,
  // Para listas paginadas: devuelve { data, meta }.
  page: async <T>(path: string, query?: Options['query']) => (await send(path, { query })) as Page<T>,
  post: async <T>(path: string, body: unknown = {}) => ((await send(path, { method: 'POST', body })) as { data: T })?.data,
  put: async <T>(path: string, body: unknown) => ((await send(path, { method: 'PUT', body })) as { data: T })?.data,
  patch: async <T>(path: string, body: unknown) => ((await send(path, { method: 'PATCH', body })) as { data: T })?.data,
  del: async <T = null>(path: string) => ((await send(path, { method: 'DELETE' })) as { data: T } | null)?.data ?? null,
};

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Algo salió mal. Revisa tu conexión e intenta de nuevo.';
