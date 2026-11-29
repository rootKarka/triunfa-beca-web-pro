'use server';

// Server Actions de los formularios públicos (patrón BFF: Backend for Frontend).
// Validan con Zod, llaman a la API desde el servidor y traducen sus errores campo por campo.
import { fieldErrorsOf, leadSchema, preEnrollmentSchema } from '@/lib/schemas';
import { apiPost, fieldErrorsFromApi, type ApiResult } from '@/lib/server/api';

export type FormResult =
  | { ok: true; message: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

function toFormResult(result: ApiResult<{ message?: string }>): FormResult {
  if (result.ok) return { ok: true, message: result.data?.message ?? '¡Listo! Recibimos tu solicitud.' };
  const { status, body } = result;
  if (status === 429) return { ok: false, message: 'Recibimos muchos envíos desde tu conexión. Intenta en unos minutos.' };
  if (status === 409) return { ok: false, message: body.error?.message ?? 'Ya recibimos esta solicitud.' };
  if (status === 400) {
    return { ok: false, message: body.error?.message ?? 'Revisa los campos marcados.', fieldErrors: fieldErrorsFromApi(body) };
  }
  if (status === 0) return { ok: false, message: 'No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.' };
  return { ok: false, message: 'No pudimos enviar tu solicitud. Intenta nuevamente o escríbenos por WhatsApp.' };
}

const validKey = (key: unknown) => (typeof key === 'string' && key.length >= 8 && key.length <= 100 ? key : undefined);

export async function submitLead(input: unknown, idempotencyKey: string): Promise<FormResult> {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Revisa los campos marcados.', fieldErrors: fieldErrorsOf(parsed.error) };
  }
  return toFormResult(await apiPost('/api/v1/public/leads', parsed.data, { idempotencyKey: validKey(idempotencyKey) }));
}

export async function submitPreEnrollment(input: unknown): Promise<FormResult> {
  const parsed = preEnrollmentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Revisa los campos marcados.', fieldErrors: fieldErrorsOf(parsed.error) };
  }
  return toFormResult(await apiPost('/api/v1/public/pre-enrollments', parsed.data));
}
