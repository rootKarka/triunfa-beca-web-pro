'use server';

// Server Actions de los formularios públicos (patrón BFF: Backend for Frontend).
// - El navegador nunca conoce la URL de la API: llama a estas funciones y el servidor de Next.js reenvía.
// - Se valida aquí con Zod antes de llamar a la API (y la API vuelve a validar).
// - Se reenvía la IP real del visitante con un secreto compartido, para que los límites por IP de la API funcionen.
import { headers } from 'next/headers';
import { fieldErrorsOf, leadSchema, preEnrollmentSchema } from '@/lib/schemas';

export type FormResult =
  | { ok: true; message: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

type ApiError = { error?: { code?: string; message?: string; details?: unknown } };

async function visitorIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '';
}

// Errores de la API → mensajes para el formulario. Los "details" de validación traen { field, message }.
function fromApiError(status: number, body: ApiError): FormResult {
  const details = Array.isArray(body.error?.details) ? (body.error.details as { field?: string; message?: string }[]) : [];
  const fieldErrors = Object.fromEntries(
    details.filter((d) => d.field && d.message).map((d) => [d.field as string, d.message as string]),
  );

  if (status === 429) return { ok: false, message: 'Recibimos muchos envíos desde tu conexión. Intenta en unos minutos.' };
  if (status === 409) return { ok: false, message: body.error?.message ?? 'Ya recibimos esta solicitud.' };
  if (status === 400) {
    return { ok: false, message: body.error?.message ?? 'Revisa los campos marcados.', fieldErrors };
  }
  return { ok: false, message: 'No pudimos enviar tu solicitud. Intenta nuevamente o escríbenos por WhatsApp.' };
}

async function postToApi(path: string, payload: unknown, idempotencyKey?: string): Promise<FormResult> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return { ok: false, message: 'El servicio no está disponible en este momento.' };

  const ip = await visitorIp();
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        ...(process.env.BFF_SECRET && ip ? { 'X-BFF-Secret': process.env.BFF_SECRET, 'X-Client-IP': ip } : {}),
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      // Render (plan gratuito) puede tardar en despertar: se espera hasta 60 s.
      signal: AbortSignal.timeout(60_000),
    });
    const body = (await response.json().catch(() => ({}))) as ApiError & { data?: { message?: string } };
    if (!response.ok) return fromApiError(response.status, body);
    return { ok: true, message: body.data?.message ?? '¡Listo! Recibimos tu solicitud.' };
  } catch {
    return { ok: false, message: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.' };
  }
}

const validKey = (key: unknown) => (typeof key === 'string' && key.length >= 8 && key.length <= 100 ? key : undefined);

export async function submitLead(input: unknown, idempotencyKey: string): Promise<FormResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Revisa los campos marcados.', fieldErrors: fieldErrorsOf(parsed.error) };
  }
  return postToApi('/api/v1/public/leads', parsed.data, validKey(idempotencyKey));
}

export async function submitPreEnrollment(input: unknown): Promise<FormResult> {
  const parsed = preEnrollmentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Revisa los campos marcados.', fieldErrors: fieldErrorsOf(parsed.error) };
  }
  // La API recibe la fecha como "AAAA-MM-DD" (ya validada).
  return postToApi('/api/v1/public/pre-enrollments', parsed.data);
}
