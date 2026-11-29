'use client';
import { useEffect, useState } from 'react';
import { Columns3, List, Plus, Search, X } from 'lucide-react';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import { useLeads, useStaff, type LeadFilters } from '@/lib/panel/leads';
import { LEAD_SOURCE, LEAD_STATUS, LEAD_STATUS_ORDER, PRIORITY } from '@/lib/panel/labels';
import { useCatalog } from '../CatalogProvider';
import { Button } from '../ui/Button';
import { FilterSelect } from '../ui/Field';
import { ErrorState, LoadingRows, PageHeader, Pagination } from '../ui/States';
import { LeadsTable } from './LeadsTable';
import { LeadsBoard } from './LeadsBoard';
import { LeadDetailPanel } from './LeadDetailPanel';
import { NewLeadDialog } from './NewLeadDialog';

const KEYS = ['q', 'status', 'source', 'priority', 'levelId', 'assignedToId', 'sort', 'page', 'view', 'lead'] as const;

export function LeadsPage() {
  const { values, set } = useUrlFilters(KEYS);
  const { levels } = useCatalog();
  const staff = useStaff();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState(values.q);
  const isBoard = values.view === 'tablero';

  // Búsqueda con pausa de 350 ms: no se pide a la API en cada tecla.
  useEffect(() => setSearch(values.q), [values.q]);
  useEffect(() => {
    if (search.trim() === values.q) return;
    const timer = setTimeout(() => set({ q: search.trim() || null }), 350);
    return () => clearTimeout(timer);
  }, [search, values.q, set]);

  const filters: LeadFilters = {
    q: values.q || undefined,
    status: values.status || undefined,
    source: values.source || undefined,
    priority: values.priority || undefined,
    levelId: values.levelId || undefined,
    assignedToId: values.assignedToId || undefined,
    sort: values.sort || undefined,
    page: Number(values.page) || 1,
  };
  const leads = useLeads(filters);
  const hasFilters = KEYS.some((k) => !['page', 'view', 'lead', 'sort'].includes(k) && values[k]);
  const open = (id: string | null) => set({ lead: id });

  return (
    <div>
      <PageHeader
        title="Solicitudes"
        description="Familias que pidieron información por la web, el asistente, WhatsApp o en persona."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Registrar solicitud</Button>}
      />

      <div className="panel-card mb-4 flex flex-col gap-3 p-4 lg:flex-row lg:flex-wrap lg:items-center">
        <label className="relative w-full lg:w-72 lg:flex-none">
          <span className="sr-only">Buscar por nombre, celular, DNI o correo</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre, celular, DNI o correo" className="panel-input h-10 pl-9" />
        </label>
        <div className="flex min-w-0 flex-wrap gap-2 lg:flex-1">
          {!isBoard && (
            <FilterSelect label="Estado" allLabel="Todos los estados" value={values.status} onChange={(e) => set({ status: e.target.value })}
              options={LEAD_STATUS_ORDER.map((s) => ({ value: s, label: LEAD_STATUS[s].label }))} />
          )}
          <FilterSelect label="Prioridad IA" allLabel="Toda prioridad" value={values.priority} onChange={(e) => set({ priority: e.target.value })}
            options={Object.entries(PRIORITY).map(([value, p]) => ({ value, label: `Prioridad ${p.label.toLowerCase()}` }))} />
          <FilterSelect label="Canal" allLabel="Todos los canales" value={values.source} onChange={(e) => set({ source: e.target.value })}
            options={Object.entries(LEAD_SOURCE).map(([value, label]) => ({ value, label }))} />
          <FilterSelect label="Nivel" allLabel="Todos los niveles" value={values.levelId} onChange={(e) => set({ levelId: e.target.value })}
            options={levels.map((l) => ({ value: l.id, label: l.name }))} />
          <FilterSelect label="Asignada a" allLabel="Cualquier asesora" value={values.assignedToId} onChange={(e) => set({ assignedToId: e.target.value })}
            options={[{ value: 'none', label: 'Sin asignar' }, ...(staff.data ?? []).filter((u) => u.role !== 'DOCENTE').map((u) => ({ value: u.id, label: u.fullName }))]} />
          {!isBoard && (
            <FilterSelect label="Orden" allLabel="Más recientes" value={values.sort} onChange={(e) => set({ sort: e.target.value })}
              options={[{ value: 'priority', label: 'Por prioridad IA' }, { value: 'createdAt', label: 'Más antiguas' }]} />
          )}
          {hasFilters && (
            <Button variant="ghost" size="sm" className="h-10" onClick={() => { setSearch(''); set({ q: null, status: null, source: null, priority: null, levelId: null, assignedToId: null }); }}>
              <X className="size-4" />Limpiar
            </Button>
          )}
        </div>
        <div role="group" aria-label="Vista" className="flex shrink-0 self-start rounded-xl border border-gris-azul/40 p-1 lg:ml-auto lg:self-center">
          <button type="button" aria-pressed={!isBoard} onClick={() => set({ view: null })}
            className={`panel-btn h-8 px-3 ${!isBoard ? 'bg-marino text-white' : 'text-acero-oscuro hover:bg-fondo'}`}><List className="size-4" />Tabla</button>
          <button type="button" aria-pressed={isBoard} onClick={() => set({ view: 'tablero', status: null, sort: null })}
            className={`panel-btn h-8 px-3 ${isBoard ? 'bg-marino text-white' : 'text-acero-oscuro hover:bg-fondo'}`}><Columns3 className="size-4" />Tablero</button>
        </div>
      </div>

      {isBoard ? (
        <LeadsBoard filters={filters} onOpen={open} />
      ) : (
        <div className="panel-card overflow-hidden">
          {leads.data ? (
            <>
              <LeadsTable leads={leads.data.data} onOpen={open} loading={leads.isFetching} hasFilters={Boolean(hasFilters)} />
              <Pagination page={leads.data.meta.page} totalPages={leads.data.meta.totalPages} total={leads.data.meta.total} onChange={(page) => set({ page: String(page) })} />
            </>
          ) : leads.isPending ? <LoadingRows /> : <ErrorState error={leads.error} onRetry={() => leads.refetch()} />}
        </div>
      )}

      <LeadDetailPanel leadId={values.lead || null} onClose={() => open(null)} />
      <NewLeadDialog open={creating} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); open(id); }} />
    </div>
  );
}
