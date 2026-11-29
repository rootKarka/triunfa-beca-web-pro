// Textos y colores de estados (una sola fuente para todo el panel).
import type { AiPriority, LeadSource, LeadStatus, PreEnrollmentStatus } from './types';

export type Tone = 'alerta' | 'aviso' | 'exito' | 'info' | 'neutro';

export const LEAD_STATUS: Record<LeadStatus, { label: string; tone: Tone }> = {
  NUEVO: { label: 'Nueva', tone: 'info' },
  CONTACTADO: { label: 'Contactada', tone: 'aviso' },
  INTERESADO: { label: 'Interesada', tone: 'aviso' },
  PRE_MATRICULADO: { label: 'Pre-matriculada', tone: 'info' },
  MATRICULADO: { label: 'Matriculada', tone: 'exito' },
  PERDIDO: { label: 'Perdida', tone: 'neutro' },
};
export const LEAD_STATUS_ORDER: LeadStatus[] = ['NUEVO', 'CONTACTADO', 'INTERESADO', 'PRE_MATRICULADO', 'MATRICULADO', 'PERDIDO'];

export const LEAD_SOURCE: Record<LeadSource, string> = {
  FORMULARIO_WEB: 'Formulario web',
  CHATBOT: 'Asistente IA',
  WHATSAPP: 'WhatsApp',
  PRESENCIAL: 'Presencial',
};

export const PRIORITY: Record<AiPriority, { label: string; tone: Tone }> = {
  ALTA: { label: 'Alta', tone: 'alerta' },
  MEDIA: { label: 'Media', tone: 'aviso' },
  BAJA: { label: 'Baja', tone: 'neutro' },
};

export const PRE_ENROLLMENT_STATUS: Record<PreEnrollmentStatus, { label: string; tone: Tone }> = {
  PENDIENTE: { label: 'Pendiente', tone: 'aviso' },
  APROBADA: { label: 'Aprobada', tone: 'exito' },
  RECHAZADA: { label: 'Rechazada', tone: 'alerta' },
};

export const ACTIVITY_LABEL: Record<string, string> = {
  STATUS_CHANGE: 'Cambio de estado',
  NOTE: 'Nota',
  CALL: 'Llamada',
  WHATSAPP: 'WhatsApp',
  ASSIGNMENT: 'Asignación',
  AI: 'Inteligencia artificial',
};

export const AI_FEATURE: Record<string, string> = {
  ASISTENTE_WEB: 'Asistente de la web',
  CLASIFICACION_LEAD: 'Clasificación de solicitudes',
  BORRADOR_WHATSAPP: 'Borradores de WhatsApp',
  TUTOR: 'Tutor de la app',
};

// ── Fechas en hora de Perú ──
const TZ = 'America/Lima';
const dateFmt = new Intl.DateTimeFormat('es-PE', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('es-PE', { timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso));
// "2026-11-29" (fecha sin hora) → "29 nov 2026" sin corrimiento de zona horaria.
export const formatDay = (yyyyMmDd: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${yyyyMmDd}T12:00:00Z`));

export function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'ayer' : days < 30 ? `hace ${days} días` : formatDate(iso);
}

export const fullStudentName = (p: { studentFirstName: string; studentLastNameFather: string; studentLastNameMother: string }) =>
  `${p.studentFirstName} ${p.studentLastNameFather} ${p.studentLastNameMother}`;
