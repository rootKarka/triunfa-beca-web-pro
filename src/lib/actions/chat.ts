'use server';

// Server Actions del asistente: el navegador habla con Next.js y Next.js con la API.
import { z } from 'zod';
import { apiPost } from '@/lib/server/api';

export type SuggestedLead = { fullName: string; phone: string; levelId: string | null; serviceId: string | null };
export type ChatResult =
  | { ok: true; sessionId: string; reply: string; quickReplies: string[]; suggestedLead: SuggestedLead | null }
  | { ok: false; message: string };

const messageInput = z.object({
  sessionId: z.string().uuid().nullable(),
  message: z.string().trim().min(1).max(500),
});

export async function sendChatMessage(sessionId: string | null, message: string): Promise<ChatResult> {
  const parsed = messageInput.safeParse({ sessionId, message });
  if (!parsed.success) return { ok: false, message: 'Escribe un mensaje de hasta 500 caracteres.' };

  const result = await apiPost<Omit<Extract<ChatResult, { ok: true }>, 'ok'>>('/api/v1/public/chat', {
    ...(parsed.data.sessionId ? { sessionId: parsed.data.sessionId } : {}),
    message: parsed.data.message,
  });
  if (result.ok) return { ok: true, ...result.data };
  if (result.status === 429 || result.status === 503) {
    return { ok: false, message: result.body.error?.message ?? 'El asistente está ocupado. Intenta en un momento.' };
  }
  return { ok: false, message: 'No pude responder en este momento. Intenta de nuevo o escríbenos por WhatsApp.' };
}

const leadInput = z.object({
  sessionId: z.string().uuid(),
  fullName: z.string().trim().min(2, 'Escribe tu nombre').max(120),
  phone: z.string().trim().transform((v) => v.replace(/\s+/g, '')).pipe(z.string().regex(/^9\d{8}$/, 'Celular de 9 dígitos que empiece con 9')),
  levelId: z.string().uuid().nullable(),
  serviceId: z.string().uuid().nullable(),
  consent: z.literal(true, { message: 'Debes aceptar el tratamiento de tus datos' }),
});

export type ChatLeadResult = { ok: true; message: string } | { ok: false; message: string; fieldErrors?: Record<string, string> };

export async function submitChatLead(input: unknown): Promise<ChatLeadResult> {
  const parsed = leadInput.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: 'Revisa tus datos.', fieldErrors };
  }
  const result = await apiPost<{ message: string }>('/api/v1/public/chat/lead', parsed.data);
  if (result.ok) return { ok: true, message: result.data.message };
  if (result.status === 429) return { ok: false, message: 'Recibimos muchos envíos desde tu conexión. Intenta más tarde.' };
  return { ok: false, message: 'No pudimos registrar tus datos. Escríbenos por WhatsApp, por favor.' };
}
