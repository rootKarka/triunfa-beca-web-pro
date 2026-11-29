'use client';
import { LEAD_SOURCE, timeAgo, formatDateTime } from '@/lib/panel/labels';
import type { LeadListItem } from '@/lib/panel/types';
import { LeadStatusBadge, PriorityBadge } from '../ui/Badge';
import { EmptyState } from '../ui/States';

export function LeadsTable({ leads, onOpen, loading, hasFilters }: { leads: LeadListItem[]; onOpen: (id: string) => void; loading: boolean; hasFilters: boolean }) {
  if (!leads.length) {
    return <EmptyState title={hasFilters ? 'Sin resultados' : 'Aún no hay solicitudes'} message={hasFilters ? 'Prueba con otros filtros o limpia la búsqueda.' : 'Cuando una familia escriba desde la web o el asistente, aparecerá aquí.'} />;
  }
  return (
    <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading || undefined}>
      <table className="w-full min-w-[880px] text-left text-sm">
        <thead className="border-b border-celeste bg-fondo text-xs uppercase tracking-wide text-acero-oscuro">
          <tr>
            <th scope="col" className="px-5 py-3 font-bold">Interesado</th>
            <th scope="col" className="px-3 py-3 font-bold">Interés</th>
            <th scope="col" className="px-3 py-3 font-bold">Prioridad IA</th>
            <th scope="col" className="px-3 py-3 font-bold">Estado</th>
            <th scope="col" className="px-3 py-3 font-bold">Asignada</th>
            <th scope="col" className="px-5 py-3 font-bold">Recibida</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-celeste">
          {leads.map((lead) => (
            <tr key={lead.id} className="cursor-pointer hover:bg-fondo/70" onClick={() => onOpen(lead.id)}>
              <td className="px-5 py-3.5">
                {/* El botón hace la fila accesible con teclado; el clic en la fila es un atajo para el mouse. */}
                <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(lead.id); }} className="text-left font-bold text-noche hover:underline focus-visible:underline">
                  {lead.fullName}
                </button>
                <p className="text-xs text-acero-oscuro">{lead.phone} · {LEAD_SOURCE[lead.source]}</p>
              </td>
              <td className="max-w-[240px] px-3 py-3.5">
                <p className="truncate">{[lead.level?.name, lead.service?.name].filter(Boolean).join(' · ') || '—'}</p>
                {lead.aiSummary && <p className="truncate text-xs text-acero-oscuro" title={lead.aiSummary}>{lead.aiSummary}</p>}
              </td>
              <td className="px-3 py-3.5"><PriorityBadge priority={lead.aiPriority} /></td>
              <td className="px-3 py-3.5"><LeadStatusBadge status={lead.status} /></td>
              <td className="px-3 py-3.5 text-acero-oscuro">{lead.assignedTo?.fullName ?? <span className="italic">Sin asignar</span>}</td>
              <td className="whitespace-nowrap px-5 py-3.5 text-acero-oscuro" title={formatDateTime(lead.createdAt)}>{timeAgo(lead.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
