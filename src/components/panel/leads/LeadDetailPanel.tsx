'use client';
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, Bot, ClipboardPlus, Copy, ExternalLink, MessageCircle, Phone, RefreshCw, Sparkles } from 'lucide-react';
import {
  canRegisterPreEnrollment, useAddActivity, useAssign, useChangeStatus, useClassify, useLead, useStaff, useWhatsappDraft, whatsappUrl,
} from '@/lib/panel/leads';
import { PreEnrollmentFormDialog } from '../pre-enrollments/PreEnrollmentFormDialog';
import { errorMessage } from '@/lib/panel/client';
import { ACTIVITY_LABEL, LEAD_SOURCE, LEAD_STATUS, formatDateTime, timeAgo } from '@/lib/panel/labels';
import type { LeadDetail, LeadStatus } from '@/lib/panel/types';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { LeadStatusBadge, PreEnrollmentBadge, PriorityBadge } from '../ui/Badge';
import { ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';
import { LostReasonDialog } from './LostReasonDialog';

export function LeadDetailPanel({ leadId, onClose }: { leadId: string | null; onClose: () => void }) {
  const lead = useLead(leadId);
  return (
    <Dialog open={Boolean(leadId)} onClose={onClose} variant="side" title={lead.data?.fullName ?? 'Solicitud'} description={lead.data ? `${LEAD_SOURCE[lead.data.source]} · recibida ${timeAgo(lead.data.createdAt)}` : undefined}>
      {lead.data ? <LeadBody lead={lead.data} /> : lead.isPending ? <LoadingRows rows={8} /> : <ErrorState error={lead.error} onRetry={() => lead.refetch()} />}
    </Dialog>
  );
}

function Block({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-celeste py-5 first:pt-0 last:border-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Info({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-acero-oscuro">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold">{value || '—'}</dd>
    </div>
  );
}

function LeadBody({ lead }: { lead: LeadDetail }) {
  const toast = useToast();
  const staff = useStaff();
  const changeStatus = useChangeStatus();
  const assign = useAssign();
  const classify = useClassify();
  const [lostOpen, setLostOpen] = useState(false);
  const [registering, setRegistering] = useState(false);

  async function moveTo(status: LeadStatus, note?: string) {
    if (status === 'PERDIDO' && !note) { setLostOpen(true); return; }
    try {
      await changeStatus.mutateAsync({ id: lead.id, status, note });
      setLostOpen(false);
      toast.success(`Estado actualizado: ${LEAD_STATUS[status].label}`);
    } catch (error) { toast.error(errorMessage(error)); }
  }

  async function onAssign(value: string) {
    try {
      await assign.mutateAsync({ id: lead.id, assignedToId: value || null });
      toast.success(value ? 'Solicitud asignada' : 'Solicitud sin asignar');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  async function onClassify() {
    try {
      await classify.mutateAsync(lead.id);
      toast.success('La IA actualizó la prioridad y la siguiente acción');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  const advisors = (staff.data ?? []).filter((u) => u.role === 'ADMIN' || u.role === 'ASESOR');
  const forward = lead.allowedTransitions.filter((s) => s !== 'PERDIDO');

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <LeadStatusBadge status={lead.status} />
        <PriorityBadge priority={lead.aiPriority} />
      </div>

      <div className="mb-6 grid grid-cols-3 gap-2">
        <a href={`tel:+51${lead.phone}`} className="panel-btn panel-btn-outline h-11"><Phone className="size-4" />Llamar</a>
        <a href={whatsappUrl(lead.phone)} target="_blank" rel="noopener noreferrer" className="panel-btn panel-btn-outline h-11"><MessageCircle className="size-4" />WhatsApp</a>
        <button type="button" className="panel-btn panel-btn-outline h-11" onClick={() => navigator.clipboard?.writeText(lead.phone).then(() => toast.success('Celular copiado'))}>
          <Copy className="size-4" />{lead.phone}
        </button>
      </div>

      <Block title="Estado">
        {lead.allowedTransitions.length ? (
          <div className="flex flex-wrap gap-2">
            {forward.map((status) => (
              <Button key={status} size="sm" variant="outline" loading={changeStatus.isPending && changeStatus.variables?.status === status} onClick={() => moveTo(status)}>
                <ArrowRight className="size-3.5" />{LEAD_STATUS[status].label}
              </Button>
            ))}
            {lead.allowedTransitions.includes('PERDIDO') && (
              <Button size="sm" variant="ghost" className="text-alerta" onClick={() => moveTo('PERDIDO')}>Marcar como perdida</Button>
            )}
          </div>
        ) : (
          <p className="text-sm text-acero-oscuro">Esta solicitud ya terminó su proceso (matriculada).</p>
        )}
        {!lead.preEnrollment && canRegisterPreEnrollment(lead.status) && (
          <div className={`mt-3 rounded-xl border px-4 py-3 ${lead.status === 'PRE_MATRICULADO' ? 'border-aviso/30 bg-aviso/10' : 'border-celeste bg-celeste/25'}`}>
            <p className="text-sm">
              {lead.status === 'PRE_MATRICULADO'
                ? 'Figura como pre-matriculada, pero faltan los datos de la pre-matrícula. Complétalos para poder aprobarla.'
                : '¿La familia ya decidió matricularse? Registra la pre-matrícula con los datos del alumno y del apoderado.'}
            </p>
            <Button size="sm" className="mt-2" onClick={() => setRegistering(true)}>
              <ClipboardPlus className="size-4" />{lead.status === 'PRE_MATRICULADO' ? 'Completar pre-matrícula' : 'Registrar pre-matrícula'}
            </Button>
          </div>
        )}
        {lead.preEnrollment && (
          <Link href={`/panel/pre-matriculas?id=${lead.preEnrollment.id}`} className="mt-3 flex items-center justify-between rounded-xl border border-celeste bg-fondo px-4 py-3 text-sm font-bold hover:border-acero/50">
            <span>Tiene pre-matrícula</span><PreEnrollmentBadge status={lead.preEnrollment.status} />
          </Link>
        )}
      </Block>

      <Block title="Asignada a">
        <label>
          <span className="sr-only">Asesora asignada</span>
          <select className="panel-input h-11" value={lead.assignedToId ?? ''} disabled={assign.isPending} onChange={(e) => onAssign(e.target.value)}>
            <option value="">Sin asignar</option>
            {advisors.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
        </label>
      </Block>

      <Block
        title="Análisis de la IA"
        action={<Button size="sm" variant="ghost" onClick={onClassify} loading={classify.isPending}><RefreshCw className="size-3.5" />Volver a analizar</Button>}
      >
        {lead.aiSummary ? (
          <div className="space-y-3 rounded-xl border border-celeste bg-celeste/25 p-4">
            <p className="flex gap-2 text-sm"><Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-marino" />{lead.aiSummary}</p>
            {lead.aiNextAction && <p className="text-sm"><span className="font-bold">Siguiente paso sugerido:</span> {lead.aiNextAction}</p>}
            {lead.aiClassifiedAt && <p className="text-xs text-acero-oscuro">Analizada {timeAgo(lead.aiClassifiedAt)}. Es una sugerencia: la decisión es de la asesora.</p>}
          </div>
        ) : (
          <p className="text-sm text-acero-oscuro">Aún no se analizó. Pulsa "Volver a analizar" para obtener prioridad, resumen y siguiente paso.</p>
        )}
      </Block>

      <WhatsappDraft lead={lead} />

      <Block title="Datos de la solicitud">
        <dl className="grid grid-cols-2 gap-4">
          <Info label="Nivel" value={lead.level?.name} />
          <Info label="Servicio" value={lead.service?.name} />
          <Info label="DNI" value={lead.dni} />
          <Info label="Correo" value={lead.email && <a href={`mailto:${lead.email}`} className="break-all text-marino hover:underline">{lead.email}</a>} />
          <Info label="Canal" value={LEAD_SOURCE[lead.source]} />
          <Info label="Recibida" value={formatDateTime(lead.createdAt)} />
        </dl>
        {lead.message && (
          <blockquote className="mt-4 rounded-xl border-l-4 border-acero bg-fondo px-4 py-3 text-sm leading-6">“{lead.message}”</blockquote>
        )}
      </Block>

      <Activity lead={lead} />

      {registering && <PreEnrollmentFormDialog lead={lead} onClose={() => setRegistering(false)} />}
      <LostReasonDialog key={lostOpen ? 'open' : 'closed'} open={lostOpen} name={lead.fullName} loading={changeStatus.isPending} onClose={() => setLostOpen(false)} onConfirm={(note) => moveTo('PERDIDO', note)} />
    </div>
  );
}

// Borrador de WhatsApp: la IA redacta, la asesora revisa/edita y lo envía desde su WhatsApp.
function WhatsappDraft({ lead }: { lead: LeadDetail }) {
  const toast = useToast();
  const draft = useWhatsappDraft();
  const activity = useAddActivity();
  const [text, setText] = useState('');

  async function generate() {
    try {
      const result = await draft.mutateAsync(lead.id);
      setText(result.draft);
    } catch (error) { toast.error(errorMessage(error)); }
  }

  async function markSent() {
    try {
      await activity.mutateAsync({ id: lead.id, type: 'WHATSAPP', note: text.slice(0, 1000) });
      toast.success('Mensaje registrado en el historial');
      setText('');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  return (
    <Block title="Mensaje de WhatsApp">
      {text ? (
        <div className="space-y-3">
          <label>
            <span className="sr-only">Mensaje para WhatsApp</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={1000} className="panel-input py-3 leading-6" />
          </label>
          <div className="flex flex-wrap gap-2">
            <a href={whatsappUrl(lead.phone, text)} target="_blank" rel="noopener noreferrer" className="panel-btn panel-btn-gold h-10"><ExternalLink className="size-4" />Abrir en WhatsApp</a>
            <Button variant="outline" size="sm" className="h-10" onClick={markSent} loading={activity.isPending}>Registrar como enviado</Button>
            <Button variant="ghost" size="sm" className="h-10" onClick={generate} loading={draft.isPending}>Otra versión</Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" onClick={generate} loading={draft.isPending}><Bot className="size-4" />Redactar con IA</Button>
      )}
    </Block>
  );
}

function Activity({ lead }: { lead: LeadDetail }) {
  const toast = useToast();
  const add = useAddActivity();
  const [type, setType] = useState<'NOTE' | 'CALL'>('CALL');
  const [note, setNote] = useState('');

  async function submit() {
    if (!note.trim()) return;
    try {
      await add.mutateAsync({ id: lead.id, type, note: note.trim() });
      setNote('');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  return (
    <Block title="Historial">
      <div className="mb-5 rounded-xl border border-celeste p-3">
        <div role="radiogroup" aria-label="Tipo de registro" className="mb-2 flex gap-1">
          {(['CALL', 'NOTE'] as const).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => setType(t)}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${type === t ? 'bg-marino text-white' : 'text-acero-oscuro hover:bg-fondo'}`}>
              {t === 'CALL' ? 'Llamada' : 'Nota'}
            </button>
          ))}
        </div>
        <label>
          <span className="sr-only">Detalle</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder={type === 'CALL' ? '¿Qué se conversó en la llamada?' : 'Escribe una nota interna'} className="panel-input py-2" />
        </label>
        <div className="mt-2 flex justify-end"><Button size="sm" onClick={submit} loading={add.isPending} disabled={!note.trim()}>Guardar</Button></div>
      </div>

      <ol className="space-y-4">
        {lead.activities.map((a) => (
          <li key={a.id} className="relative border-l-2 border-celeste pl-4">
            <span aria-hidden="true" className={`absolute -left-[5px] top-1.5 size-2 rounded-full ${a.type === 'AI' ? 'bg-dorado' : 'bg-acero'}`} />
            <p className="text-xs font-bold text-acero-oscuro">
              {ACTIVITY_LABEL[a.type] ?? a.type} · {a.user?.fullName ?? (a.type === 'AI' ? 'Asistente IA' : 'Sistema')} · <time dateTime={a.createdAt} title={formatDateTime(a.createdAt)}>{timeAgo(a.createdAt)}</time>
            </p>
            {a.type === 'STATUS_CHANGE' && a.toStatus && (
              <p className="mt-0.5 text-sm font-semibold">{a.fromStatus ? `${LEAD_STATUS[a.fromStatus].label} → ` : ''}{LEAD_STATUS[a.toStatus].label}</p>
            )}
            {a.note && <p className="mt-0.5 whitespace-pre-line text-sm leading-6">{a.note}</p>}
          </li>
        ))}
        {!lead.activities.length && <li className="text-sm text-acero-oscuro">Sin movimientos todavía.</li>}
      </ol>
    </Block>
  );
}
