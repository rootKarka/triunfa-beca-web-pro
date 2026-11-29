// Cliente HTTP hacia la API, usado SOLO en el servidor (Server Actions).
// - La URL de la API nunca llega al navegador.
// - Reenvía la IP real del visitante firmada con BFF_SECRET (para los límites por IP de la API).
import 'server-only';
import { headers } from 'next/headers';

export type ApiErrorBody = { error?: { code?: string; message?: string; details?: unknown } };
export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; body: ApiErrorBody };

async function visitorIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '';
}

export async function apiPost<T>(path: string, payload: unknown, options: { idempotencyKey?: string } = {}): Promise<ApiResult<T>> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return { ok: false, status: 503, body: { error: { message: 'Falta API_URL' } } };

  const ip = await visitorIp();
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
        ...(process.env.BFF_SECRET && ip ? { 'X-BFF-Secret': process.env.BFF_SECRET, 'X-Client-IP': ip } : {}),
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      // Render (plan gratuito) puede tardar en despertar: se espera hasta 60 s.
      signal: AbortSignal.timeout(60_000),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, status: response.status, body };
    return { ok: true, status: response.status, data: (body as { data: T }).data };
  } catch {
    return { ok: false, status: 0, body: {} };
  }
}

// Detalles de validación de la API → { campo: mensaje }
export function fieldErrorsFromApi(body: ApiErrorBody): Record<string, string> {
  const details = Array.isArray(body.error?.details) ? (body.error.details as { field?: string; message?: string }[]) : [];
  return Object.fromEntries(details.filter((d) => d.field && d.message).map((d) => [d.field as string, d.message as string]));
}
