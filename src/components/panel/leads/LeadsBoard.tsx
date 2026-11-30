'use client';
// Tablero por estados. Se puede arrastrar una tarjeta (computadora) o usar "Mover a…" (celular y teclado).
// Solo se resaltan las columnas permitidas por la máquina de estados; la API vuelve a validarlo.
import { useState, type DragEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { canTransition, canTransitionManually, leadKeys, useChangeStatus, useLeadBoard, type LeadFilters } from '@/lib/panel/leads';
import { PreEnrollmentFormDialog } from '../pre-enrollments/PreEnrollmentFormDialog';
import { errorMessage, type Page } from '@/lib/panel/client';
import { LEAD_SOURCE, LEAD_STATUS, LEAD_STATUS_ORDER, timeAgo } from '@/lib/panel/labels';
import type { LeadListItem, LeadStatus } from '@/lib/panel/types';
import { PriorityBadge } from '../ui/Badge';
import { ErrorState, Skeleton } from '../ui/States';
import { useToast } from '../ui/Toast';
import { StickyScroll } from '../ui/StickyScroll';
import { LostReasonDialog } from './LostReasonDialog';

export function LeadsBoard({ filters, onOpen }: { filters: LeadFilters; onOpen: (id: string) => void }) {
  const board = useLeadBoard(filters, true);
  const change = useChangeStatus();
  const client = useQueryClient();
  const toast = useToast();
  const [dragging, setDragging] = useState<LeadListItem | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [lost, setLost] = useState<LeadListItem | null>(null);
  const [registering, setRegistering] = useState<LeadListItem | null>(null);

  // "Pre-matriculada" no es un simple cambio de estado: abre el formulario de pre-matrícula.
  // "Matriculada" solo la pone el sistema al aprobar la pre-matrícula.
  const allowedFor = (lead: LeadListItem, status: LeadStatus) =>
    status === 'PRE_MATRICULADO' ? canTransition(lead.status, status) : canTransitionManually(lead.status, status);

  const key = leadKeys.board(filters);

  async function move(lead: LeadListItem, status: LeadStatus, note?: string) {
    if (status === 'MATRICULADO') {
      toast.error('Pasa a "Matriculada" sola cuando se aprueba su pre-matrícula.');
      return;
    }
    if (status === 'PRE_MATRICULADO' && canTransition(lead.status, status)) { setRegistering(lead); return; }
    if (!canTransitionManually(lead.status, status)) {
      toast.error(`No se puede pasar de "${LEAD_STATUS[lead.status].label}" a "${LEAD_STATUS[status].label}".`);
      return;
    }
    if (status === 'PERDIDO' && !note) { setLost(lead); return; }

    // Actualización optimista: la tarjeta se mueve al instante y vuelve si la API rechaza el cambio.
    const previous = client.getQueryData<Page<LeadListItem>>(key);
    client.setQueryData<Page<LeadListItem>>(key, (page) => page && { ...page, data: page.data.map((l) => (l.id === lead.id ? { ...l, status } : l)) });
    try {
      await change.mutateAsync({ id: lead.id, status, note });
      toast.success(`${lead.fullName}: ${LEAD_STATUS[status].label}`);
      setLost(null);
    } catch (error) {
      client.setQueryData(key, previous);
      toast.error(errorMessage(error));
    }
  }

  if (!board.data) {
    return board.isPending ? (
      <div className="flex gap-4 overflow-hidden">{LEAD_STATUS_ORDER.map((s) => <Skeleton key={s} className="h-[420px] w-[272px] shrink-0 rounded-2xl" />)}</div>
    ) : (
      <div className="panel-card"><ErrorState error={board.error} onRetry={() => board.refetch()} /></div>
    );
  }

  const leads = board.data.data;
  const truncated = board.data.meta.total > leads.length;

  return (
    <div>
      {truncated && (
        <p className="mb-3 text-xs text-acero-oscuro">Se muestran las {leads.length} solicitudes más recientes de {board.data.meta.total}. Usa los filtros o la vista de tabla para ver el resto.</p>
      )}
      <StickyScroll label="Desplazar el tablero" step={288}>
      <div className="flex w-max gap-4 pb-4">
        {LEAD_STATUS_ORDER.map((status) => {
          const items = leads.filter((l) => l.status === status);
          const allowed = dragging ? allowedFor(dragging, status) : false;
          const onDrop = (e: DragEvent) => {
            e.preventDefault();
            setOver(null);
            if (dragging && dragging.status !== status) move(dragging, status);
            setDragging(null);
          };
          return (
            <section
              key={status}
              aria-label={`${LEAD_STATUS[status].label}: ${items.length}`}
              onDragOver={(e) => { if (allowed) { e.preventDefault(); setOver(status); } }}
              onDragLeave={() => setOver((s) => (s === status ? null : s))}
              onDrop={onDrop}
              className={`flex w-[272px] shrink-0 flex-col rounded-2xl border transition-colors
                ${over === status ? 'border-acero bg-celeste/50' : dragging && allowed ? 'border-dashed border-acero/60 bg-fondo' : 'border-celeste bg-fondo/60'}
                ${dragging && !allowed && dragging.status !== status ? 'opacity-50' : ''}`}
            >
              <header className="flex items-center justify-between rounded-t-2xl border-b border-celeste bg-white px-4 py-3">
                <h2 className="text-sm font-extrabold">{LEAD_STATUS[status].label}</h2>
                <span className="grid min-w-7 place-items-center rounded-full bg-celeste px-2 py-0.5 text-xs font-extrabold">{items.length}</span>
              </header>
              <div className="flex min-h-[360px] flex-1 flex-col gap-2.5 p-2.5">
                {items.map((lead) => (
                  <article
                    key={lead.id}
                    draggable={lead.status !== 'MATRICULADO'}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDragging(lead); }}
                    onDragEnd={() => { setDragging(null); setOver(null); }}
                    className="rounded-xl border border-celeste bg-white p-3 shadow-sm transition hover:border-acero/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => onOpen(lead.id)} className="min-w-0 text-left">
                        <span className="block truncate text-sm font-extrabold hover:underline">{lead.fullName}</span>
                        <span className="block truncate text-xs text-acero-oscuro">{lead.level?.name ?? 'Nivel por definir'}</span>
                      </button>
                      <PriorityBadge priority={lead.aiPriority} />
                    </div>
                    {lead.aiSummary && <p className="mt-2 line-clamp-2 text-xs leading-4 text-noche/80">{lead.aiSummary}</p>}
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-celeste pt-2 text-[11px] text-acero-oscuro">
                      <span className="truncate">{LEAD_SOURCE[lead.source]} · {timeAgo(lead.createdAt)}</span>
                      {lead.status !== 'MATRICULADO' && (
                        <label>
                          <span className="sr-only">Mover a</span>
                          <select
                            value=""
                            onChange={(e) => e.target.value && move(lead, e.target.value as LeadStatus)}
                            className="max-w-[92px] rounded-md border border-gris-azul/40 bg-white px-1 py-0.5 text-[11px] font-semibold text-noche"
                          >
                            <option value="">Mover a…</option>
                            {LEAD_STATUS_ORDER.filter((s) => allowedFor(lead, s)).map((s) => (
                              <option key={s} value={s}>{s === 'PRE_MATRICULADO' ? 'Pre-matricular…' : LEAD_STATUS[s].label}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  </article>
                ))}
                {!items.length && (
                  <p className="grid min-h-28 flex-1 place-items-center rounded-lg border border-dashed border-gris-azul/50 px-3 text-center text-xs text-acero-oscuro">
                    {dragging && allowed ? 'Suelta aquí' : 'Sin solicitudes'}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
      </StickyScroll>
      {registering && <PreEnrollmentFormDialog lead={registering} onClose={() => setRegistering(null)} />}
      <LostReasonDialog
        key={lost?.id ?? 'none'}
        open={Boolean(lost)} name={lost?.fullName} loading={change.isPending}
        onClose={() => setLost(null)} onConfirm={(note) => lost && move(lost, 'PERDIDO', note)}
      />
    </div>
  );
}
