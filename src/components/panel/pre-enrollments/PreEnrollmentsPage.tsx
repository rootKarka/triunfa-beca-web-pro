'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheckBig, Copy, Search, TriangleAlert, CircleX } from 'lucide-react';
import { api, errorMessage } from '@/lib/panel/client';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import { formatDateTime, formatDay, fullStudentName, timeAgo } from '@/lib/panel/labels';
import { formatTime } from '@/lib/format';
import type { ApprovalResult, PreEnrollmentDetail, PreEnrollmentListItem, PreEnrollmentStatus } from '@/lib/panel/types';
import { PreEnrollmentBadge, LeadStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog, Dialog } from '../ui/Dialog';
import { TextArea } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Pagination } from '../ui/States';
import { useToast } from '../ui/Toast';

const TABS: { value: PreEnrollmentStatus | ''; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'APROBADA', label: 'Aprobadas' },
  { value: 'RECHAZADA', label: 'Rechazadas' },
  { value: '', label: 'Todas' },
];

export function PreEnrollmentsPage() {
  const { values, set } = useUrlFilters(['status', 'q', 'page', 'id'] as const);
  const status = values.status === 'TODAS' ? '' : values.status || 'PENDIENTE';
  const [search, setSearch] = useState(values.q);

  useEffect(() => setSearch(values.q), [values.q]);
  useEffect(() => {
    if (search.trim() === values.q) return;
    const t = setTimeout(() => set({ q: search.trim() || null }), 350);
    return () => clearTimeout(t);
  }, [search, values.q, set]);

  const query = { status: status || undefined, q: values.q || undefined, page: Number(values.page) || 1, limit: 20 };
  const list = useQuery({
    queryKey: ['pre-enrollments', 'list', query],
    queryFn: () => api.page<PreEnrollmentListItem>('admin/pre-enrollments', query),
    placeholderData: (prev) => prev,
  });
  const counts = (list.data?.meta.counts ?? {}) as Partial<Record<PreEnrollmentStatus, number>>;

  return (
    <div>
      <PageHeader title="Pre-matrículas" description="Familias que completaron el formulario de la web. Al aprobar se crea la matrícula y los accesos a la app." />

      <div className="panel-card mb-4 flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Estado" className="flex flex-wrap gap-1">
          {TABS.map((tab) => {
            const active = status === tab.value;
            const count = tab.value ? counts[tab.value] : undefined;
            return (
              <button key={tab.label} type="button" role="tab" aria-selected={active}
                onClick={() => set({ status: tab.value === 'PENDIENTE' ? null : tab.value || 'TODAS' })}
                className={`panel-btn h-9 px-3 ${active ? 'bg-marino text-white' : 'text-acero-oscuro hover:bg-fondo'}`}>
                {tab.label}
                {count !== undefined && <span className={`rounded-full px-1.5 text-xs ${active ? 'bg-white/20' : 'bg-celeste text-noche'}`}>{count}</span>}
              </button>
            );
          })}
        </div>
        <label className="relative sm:w-72">
          <span className="sr-only">Buscar por alumno, DNI o apoderado</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Alumno, DNI o apoderado" className="panel-input h-10 pl-9" />
        </label>
      </div>

      <div className="panel-card overflow-hidden">
        {list.data ? (
          list.data.data.length ? (
            <>
              <div className={`overflow-x-auto ${list.isFetching ? 'opacity-60' : ''}`}>
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-celeste bg-fondo text-xs uppercase tracking-wide text-acero-oscuro">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-bold">Alumno</th>
                      <th scope="col" className="px-3 py-3 font-bold">Programa</th>
                      <th scope="col" className="px-3 py-3 font-bold">Turno</th>
                      <th scope="col" className="px-3 py-3 font-bold">Apoderado</th>
                      <th scope="col" className="px-3 py-3 font-bold">Estado</th>
                      <th scope="col" className="px-5 py-3 font-bold">Enviada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-celeste">
                    {list.data.data.map((p) => (
                      <tr key={p.id} className="cursor-pointer hover:bg-fondo/70" onClick={() => set({ id: p.id })}>
                        <td className="px-5 py-3.5">
                          <button type="button" onClick={(e) => { e.stopPropagation(); set({ id: p.id }); }} className="text-left font-bold hover:underline">{fullStudentName(p)}</button>
                          <p className="text-xs text-acero-oscuro">DNI {p.studentDni}</p>
                        </td>
                        <td className="px-3 py-3.5">{p.level.name} · {p.grade.name}<p className="text-xs text-acero-oscuro">{p.service.name}</p></td>
                        <td className="px-3 py-3.5">{p.shift.name}</td>
                        <td className="px-3 py-3.5">{p.guardianFullName}<p className="text-xs text-acero-oscuro">{p.guardianPhone}</p></td>
                        <td className="px-3 py-3.5"><PreEnrollmentBadge status={p.status} /></td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-acero-oscuro">{timeAgo(p.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={list.data.meta.page} totalPages={list.data.meta.totalPages} total={list.data.meta.total} onChange={(page) => set({ page: String(page) })} />
            </>
          ) : (
            <EmptyState title={status === 'PENDIENTE' && !values.q ? 'No hay pre-matrículas pendientes' : 'Sin resultados'} message={status === 'PENDIENTE' && !values.q ? 'Las nuevas solicitudes del formulario de matrícula aparecerán aquí.' : undefined} />
          )
        ) : list.isPending ? <LoadingRows /> : <ErrorState error={list.error} onRetry={() => list.refetch()} />}
      </div>

      <PreEnrollmentDetailDialog id={values.id || null} onClose={() => set({ id: null })} />
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-acero-oscuro">{label}</dt>
      <dd className="text-right font-semibold">{value || '—'}</dd>
    </div>
  );
}

function PreEnrollmentDetailDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const client = useQueryClient();
  const toast = useToast();
  const detail = useQuery({ queryKey: ['pre-enrollments', 'detail', id], queryFn: () => api.get<PreEnrollmentDetail>(`admin/pre-enrollments/${id}`), enabled: Boolean(id) });
  const [confirming, setConfirming] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [result, setResult] = useState<ApprovalResult | null>(null);

  const refresh = () => {
    client.invalidateQueries({ queryKey: ['pre-enrollments'] });
    client.invalidateQueries({ queryKey: ['leads'] });
    client.invalidateQueries({ queryKey: ['dashboard'] });
    client.invalidateQueries({ queryKey: ['students'] });
  };
  const approve = useMutation({ mutationFn: () => api.post<ApprovalResult>(`admin/pre-enrollments/${id}/approve`), onSuccess: refresh });
  const reject = useMutation({ mutationFn: (r: string) => api.post(`admin/pre-enrollments/${id}/reject`, { reason: r }), onSuccess: refresh });

  async function onApprove() {
    try {
      setResult(await approve.mutateAsync());
      setConfirming(false);
    } catch (error) { setConfirming(false); toast.error(errorMessage(error)); }
  }

  async function onReject() {
    if (reason.trim().length < 5) { setReasonError('Explica brevemente el motivo (mínimo 5 caracteres)'); return; }
    try {
      await reject.mutateAsync(reason.trim());
      toast.success('Pre-matrícula rechazada');
      setRejecting(false);
      setReason('');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  const p = detail.data;
  const pending = p?.status === 'PENDIENTE';

  return (
    <>
      <Dialog
        open={Boolean(id) && !result}
        onClose={onClose}
        variant="side"
        title={p ? fullStudentName(p) : 'Pre-matrícula'}
        description={p ? `Enviada el ${formatDateTime(p.createdAt)}` : undefined}
        footer={pending ? (
          <>
            <Button variant="outline" onClick={() => setRejecting(true)}><CircleX className="size-4" />Rechazar</Button>
            <Button onClick={() => setConfirming(true)}><CircleCheckBig className="size-4" />Aprobar matrícula</Button>
          </>
        ) : undefined}
      >
        {p ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <PreEnrollmentBadge status={p.status} />
              {p.lead && <span className="flex items-center gap-1.5 text-xs text-acero-oscuro">Solicitud vinculada: <LeadStatusBadge status={p.lead.status} /></span>}
            </div>
            {p.status === 'RECHAZADA' && p.rejectionReason && (
              <p className="rounded-xl border border-alerta/20 bg-alerta/5 px-4 py-3 text-sm"><span className="font-bold">Motivo del rechazo:</span> {p.rejectionReason}</p>
            )}
            {p.enrollment && <p className="rounded-xl border border-exito/20 bg-exito/5 px-4 py-3 text-sm">Matriculado en el ciclo <span className="font-bold">{p.enrollment.period}</span>.</p>}
            <section>
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Estudiante</h3>
              <dl className="divide-y divide-celeste">
                <Row label="DNI" value={p.studentDni} />
                <Row label="Nacimiento" value={formatDay(p.studentBirthDate.slice(0, 10))} />
                <Row label="Celular" value={p.studentPhone} />
                <Row label="Correo" value={p.studentEmail} />
              </dl>
            </section>
            <section>
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Programa</h3>
              <dl className="divide-y divide-celeste">
                <Row label="Nivel y grado" value={`${p.level.name} · ${p.grade.name}`} />
                <Row label="Servicio" value={p.service.name} />
                <Row label="Turno" value={`${p.shift.name} (${formatTime(p.shift.startTime)} – ${formatTime(p.shift.endTime)})`} />
              </dl>
            </section>
            <section>
              <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Apoderado</h3>
              <dl className="divide-y divide-celeste">
                <Row label="Nombre" value={p.guardianFullName} />
                <Row label="DNI" value={p.guardianDni} />
                <Row label="Celular" value={p.guardianPhone} />
                <Row label="Correo" value={p.guardianEmail} />
              </dl>
            </section>
          </div>
        ) : detail.isPending ? <LoadingRows /> : <ErrorState error={detail.error} onRetry={() => detail.refetch()} />}
      </Dialog>

      <ConfirmDialog
        open={confirming} onClose={() => setConfirming(false)} onConfirm={onApprove} loading={approve.isPending}
        title="¿Aprobar esta matrícula?" confirmLabel="Sí, aprobar"
        message={<>Se creará la ficha del alumno, su matrícula del ciclo actual y los usuarios de la app para el alumno y el apoderado. <strong>Las contraseñas temporales se mostrarán una sola vez.</strong></>}
      />

      <Dialog
        open={rejecting} onClose={() => setRejecting(false)} title="Rechazar pre-matrícula"
        footer={<><Button variant="outline" onClick={() => setRejecting(false)}>Cancelar</Button><Button variant="danger" loading={reject.isPending} onClick={onReject}>Rechazar</Button></>}
      >
        <TextArea label="Motivo" value={reason} maxLength={500} rows={3} error={reasonError} hint="Ejemplo: no hay vacantes en el turno elegido." onChange={(e) => { setReason(e.target.value); setReasonError(''); }} />
      </Dialog>

      <Dialog
        open={Boolean(result)} onClose={() => { setResult(null); onClose(); }} title="Matrícula creada"
        description={result ? `Ciclo ${result.period}` : undefined}
        footer={<Button onClick={() => { setResult(null); onClose(); }}>Listo, ya las anoté</Button>}
      >
        {result && <Credentials result={result} />}
      </Dialog>
    </>
  );
}

function Credentials({ result }: { result: ApprovalResult }) {
  const toast = useToast();
  if (!result.credentials.length) return <p className="text-sm">{result.message}</p>;
  const copyAll = () => {
    const text = result.credentials.map((c) => `${c.role === 'ALUMNO' ? 'Alumno' : 'Apoderado'}: ${c.email} / ${c.temporaryPassword}`).join('\n');
    navigator.clipboard?.writeText(text).then(() => toast.success('Accesos copiados'));
  };
  return (
    <div className="space-y-4">
      <p className="flex gap-2 rounded-xl border border-aviso/30 bg-aviso/10 px-4 py-3 text-sm">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-aviso" />
        Entrega estas contraseñas temporales a la familia. Por seguridad no se volverán a mostrar.
      </p>
      <ul className="space-y-3">
        {result.credentials.map((c) => (
          <li key={c.email} className="rounded-xl border border-celeste p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">{c.role === 'ALUMNO' ? 'Alumno' : 'Apoderado'}</p>
            <p className="mt-1 break-all text-sm font-semibold">{c.email}</p>
            <p className="mt-1 font-mono text-lg font-bold tracking-wider">{c.temporaryPassword}</p>
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={copyAll}><Copy className="size-4" />Copiar todo</Button>
    </div>
  );
}
