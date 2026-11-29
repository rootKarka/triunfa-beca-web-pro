import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { LEAD_STATUS, PRE_ENROLLMENT_STATUS, PRIORITY, type Tone } from '@/lib/panel/labels';
import type { AiPriority, LeadStatus, PreEnrollmentStatus } from '@/lib/panel/types';

const TONES: Record<Tone, string> = {
  alerta: 'border-alerta/25 bg-alerta/10 text-alerta',
  aviso: 'border-aviso/25 bg-aviso/10 text-aviso',
  exito: 'border-exito/25 bg-exito/10 text-exito',
  info: 'border-acero/25 bg-celeste/60 text-marino',
  neutro: 'border-gris-azul/30 bg-fondo text-acero-oscuro',
};

export function Badge({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export const LeadStatusBadge = ({ status }: { status: LeadStatus }) => <Badge tone={LEAD_STATUS[status].tone}>{LEAD_STATUS[status].label}</Badge>;

export const PreEnrollmentBadge = ({ status }: { status: PreEnrollmentStatus }) => (
  <Badge tone={PRE_ENROLLMENT_STATUS[status].tone}>{PRE_ENROLLMENT_STATUS[status].label}</Badge>
);

export function PriorityBadge({ priority }: { priority: AiPriority | null }) {
  if (!priority) return <Badge tone="neutro">Sin clasificar</Badge>;
  return (
    <span aria-label={`Prioridad según IA: ${PRIORITY[priority].label}`}>
      <Badge tone={PRIORITY[priority].tone}><Sparkles aria-hidden="true" className="size-3" />{PRIORITY[priority].label}</Badge>
    </span>
  );
}
