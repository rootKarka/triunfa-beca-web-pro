'use client';
// Pasar lista: el docente elige el día y el grupo, marca a cada alumno y guarda todo de una vez.
// Los cambios quedan como borrador hasta "Guardar": así un toque por error no se registra solo.
// La API vuelve a validar cada regla (roles, fechas, QR); aquí solo se refleja lo que permite.
import { useEffect, useMemo, useState } from 'react';
import { CheckCheck, ChevronLeft, ChevronRight, Hand, Info, QrCode, Search, Undo2 } from 'lucide-react';
import { longDate, shiftWeekday, useRoll, useSaveRoll, type RollChange } from '@/lib/panel/attendance';
import { errorMessage } from '@/lib/panel/client';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import type { RollStatus, RollStudent } from '@/lib/panel/types';
import type { Tone } from '@/lib/panel/labels';
import { useCatalog } from '../CatalogProvider';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { FilterSelect } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows, PageHeader } from '../ui/States';
import { useToast } from '../ui/Toast';

const STATUS: Record<RollStatus, { label: string; tone: Tone; active: string }> = {
  PRESENTE: { label: 'Presente', tone: 'exito', active: 'bg-exito text-white' },
  TARDANZA: { label: 'Tardanza', tone: 'aviso', active: 'bg-aviso text-white' },
  AUSENTE: { label: 'Ausente', tone: 'alerta', active: 'bg-alerta text-white' },
};
const ORDER: RollStatus[] = ['PRESENTE', 'TARDANZA', 'AUSENTE'];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const saved = (s: RollStudent): RollStatus => s.record?.status ?? 'AUSENTE';
const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hour = (iso: string) => new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' }).format(new Date(iso));

export function AttendancePage() {
  const { values, set } = useUrlFilters(['date', 'levelId', 'gradeId', 'shiftId'] as const);
  const { levels, shifts } = useCatalog();
  const toast = useToast();
  const roll = useRoll({
    date: values.date || undefined, levelId: values.levelId || undefined,
    gradeId: values.gradeId || undefined, shiftId: values.shiftId || undefined,
  });
  const save = useSaveRoll();
  const [draft, setDraft] = useState<Record<string, RollStatus>>({});
  const [search, setSearch] = useState('');

  const data = roll.data;
  const grades = levels.find((l) => l.id === values.levelId)?.grades ?? [];
  const byId = useMemo(() => new Map((data?.students ?? []).map((s) => [s.id, s])), [data]);
  const effective = (s: RollStudent) => draft[s.id] ?? saved(s);

  // Solo cuentan los cambios que de verdad difieren de lo guardado.
  const changes: RollChange[] = Object.entries(draft)
    .filter(([id, status]) => { const s = byId.get(id); return s && saved(s) !== status; })
    .map(([studentId, status]) => ({ studentId, status }));
  const dirty = changes.length > 0;

  // Avisar antes de cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Cambiar el día o el grupo descarta el borrador (pregunta antes).
  function changeFilters(next: Partial<Record<'date' | 'levelId' | 'gradeId' | 'shiftId', string | null>>) {
    if (dirty && !window.confirm(`Tienes ${changes.length} ${changes.length === 1 ? 'cambio' : 'cambios'} sin guardar. ¿Descartarlos?`)) return;
    setDraft({});
    set(next);
  }
  const goTo = (date: string) => changeFilters({ date: data && date === data.today ? null : date });

  function mark(s: RollStudent, status: RollStatus) {
    setDraft((d) => {
      const { [s.id]: _previous, ...rest } = d;
      return saved(s) === status ? rest : { ...rest, [s.id]: status };
    });
  }

  const visible = useMemo(() => {
    const term = normalize(search.trim());
    const list = data?.students ?? [];
    return term ? list.filter((s) => normalize(s.fullName).includes(term) || s.dni.includes(term)) : list;
  }, [data, search]);

  const absentVisible = visible.filter((s) => effective(s) === 'AUSENTE');
  function markAllPresent() {
    setDraft((d) => {
      const next = { ...d };
      for (const s of absentVisible) next[s.id] = 'PRESENTE';
      return next;
    });
  }

  async function onSave() {
    if (!data || !dirty) return;
    try {
      const result = await save.mutateAsync({ date: data.date, changes });
      setDraft({});
      toast.success(`Asistencia guardada: ${result.saved} ${result.saved === 1 ? 'cambio' : 'cambios'} del ${longDate(data.date)}.`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  const counts = useMemo(() => {
    const c = { PRESENTE: 0, TARDANZA: 0, AUSENTE: 0 };
    for (const s of data?.students ?? []) c[draft[s.id] ?? saved(s)]++;
    return c;
  }, [data, draft]);

  return (
    <div>
      <PageHeader title="Asistencia" description="Pasa lista por día y grupo. Los cambios se guardan juntos al final." />

      <div className="panel-card mb-4 flex flex-col gap-3 p-4 md:flex-row md:flex-wrap md:items-center">
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Día de clase anterior" disabled={!data} onClick={() => data && goTo(shiftWeekday(data.date, -1))} className="panel-btn panel-btn-ghost size-10 px-0"><ChevronLeft className="size-4" /></button>
          <label className="block">
            <span className="sr-only">Fecha</span>
            <input type="date" className="panel-input h-10 w-40" value={data?.date ?? values.date} max={data?.today}
              onChange={(e) => e.target.value && goTo(e.target.value)} />
          </label>
          <button type="button" aria-label="Día de clase siguiente" disabled={!data || shiftWeekday(data.date, 1) > data.today}
            onClick={() => data && goTo(shiftWeekday(data.date, 1))} className="panel-btn panel-btn-ghost size-10 px-0"><ChevronRight className="size-4" /></button>
          {data && data.date !== data.today && <Button size="sm" variant="outline" onClick={() => goTo(data.today)}>Hoy</Button>}
        </div>
        <div className="flex min-w-0 flex-wrap gap-2 md:flex-1">
          <FilterSelect label="Nivel" allLabel="Todos los niveles" value={values.levelId}
            onChange={(e) => changeFilters({ levelId: e.target.value, gradeId: null })} options={levels.map((l) => ({ value: l.id, label: l.name }))} />
          <FilterSelect label="Grado" allLabel={values.levelId ? 'Todos los grados' : 'Elige un nivel'} value={values.gradeId} disabled={!values.levelId}
            onChange={(e) => changeFilters({ gradeId: e.target.value })} options={grades.map((g) => ({ value: g.id, label: g.name }))} />
          <FilterSelect label="Turno" allLabel="Todos los turnos" value={values.shiftId}
            onChange={(e) => changeFilters({ shiftId: e.target.value })} options={shifts.map((s) => ({ value: s.id, label: s.name }))} />
        </div>
      </div>

      {data && !data.editable && data.reason && (
        <p role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-acero/25 bg-celeste/50 px-4 py-3 text-sm font-semibold text-marino">
          <Info className="mt-0.5 size-4 shrink-0" />{data.reason}
        </p>
      )}

      <div className="panel-card overflow-hidden">
        {data ? (
          <>
            <div className="flex flex-col gap-3 border-b border-celeste px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold first-letter:uppercase">{longDate(data.date)}</h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
                  <Badge tone="exito">{plural(counts.PRESENTE, 'presente', 'presentes')}</Badge>
                  <Badge tone="aviso">{plural(counts.TARDANZA, 'tardanza', 'tardanzas')}</Badge>
                  <Badge tone="alerta">{plural(counts.AUSENTE, 'ausente', 'ausentes')}</Badge>
                  <span className="text-xs text-acero-oscuro">de {data.students.length} alumnos</span>
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative w-full sm:w-60">
                  <span className="sr-only">Buscar en la lista por nombre o DNI</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar en la lista" className="panel-input h-10 pl-9" />
                </label>
                {data.editable && (
                  <Button variant="outline" size="sm" onClick={markAllPresent} disabled={absentVisible.length === 0}>
                    <CheckCheck className="size-4" />Marcar {search ? 'visibles' : 'todos'} presentes
                  </Button>
                )}
              </div>
            </div>

            {visible.length ? (
              <div className={`overflow-x-auto ${roll.isFetching ? 'opacity-60' : ''}`}>
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-celeste bg-fondo text-xs uppercase tracking-wide text-acero-oscuro">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-bold">Alumno</th>
                      <th scope="col" className="px-3 py-3 font-bold">Asistencia</th>
                      <th scope="col" className="px-3 py-3 font-bold">Grupo</th>
                      <th scope="col" className="px-5 py-3 font-bold">Registro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-celeste">
                    {visible.map((s) => {
                      const value = effective(s);
                      const changed = value !== saved(s);
                      const qrLocked = s.record?.method === 'QR' && !data.canRemoveQr;
                      return (
                        <tr key={s.id} className={changed ? 'bg-celeste/40' : undefined}>
                          <td className="px-5 py-3">
                            <p className="font-bold">{s.fullName}</p>
                            <p className="text-xs text-acero-oscuro">DNI {s.dni}</p>
                          </td>
                          <td className="px-3 py-3">
                            {data.editable ? (
                              <StatusPicker name={s.fullName} value={value} onChange={(st) => mark(s, st)} lockAbsent={qrLocked} />
                            ) : (
                              <Badge tone={STATUS[value].tone}>{STATUS[value].label}</Badge>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            {s.level.name} · {s.grade}
                            <p className="text-xs text-acero-oscuro">{s.shift}</p>
                          </td>
                          <td className="px-5 py-3 text-xs text-acero-oscuro">
                            {changed ? (
                              <span className="font-bold text-marino">Cambio sin guardar</span>
                            ) : s.record ? (
                              <span className="inline-flex flex-wrap items-center gap-1.5">
                                {s.record.method === 'QR'
                                  ? <span className="inline-flex items-center gap-1 font-bold text-noche"><QrCode className="size-3.5" />QR</span>
                                  : <span className="inline-flex items-center gap-1 font-bold text-noche"><Hand className="size-3.5" />Manual</span>}
                                <span>{hour(s.record.at)}{s.record.markedBy && ` · ${s.record.markedBy}`}</span>
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title={search ? 'Nadie coincide con la búsqueda' : 'No hay alumnos en este grupo'}
                message={search ? 'Prueba con otro nombre o DNI.' : 'No hay alumnos con matrícula activa en esa fecha para estos filtros.'}
              />
            )}
            <p className="border-t border-celeste px-5 py-3 text-xs text-acero-oscuro">
              Con QR, la tardanza se marca sola si el alumno llega más de {data.tolerance} minutos después de la hora de entrada de su turno. La tardanza cuenta como asistencia.
            </p>
          </>
        ) : roll.isPending ? <LoadingRows /> : <ErrorState error={roll.error} onRetry={() => roll.refetch()} />}
      </div>

      {dirty && (
        // Botones a la izquierda: los avisos (toasts) salen abajo a la derecha y no deben taparlos.
        <div className="sticky bottom-4 z-20 mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-acero/30 bg-white px-5 py-3 shadow-xl">
          <Button onClick={onSave} loading={save.isPending}>Guardar {changes.length} {changes.length === 1 ? 'cambio' : 'cambios'}</Button>
          <Button variant="ghost" onClick={() => setDraft({})} disabled={save.isPending}><Undo2 className="size-4" />Descartar</Button>
          <p className="text-sm font-bold text-acero-oscuro">{changes.length} {changes.length === 1 ? 'cambio sin guardar' : 'cambios sin guardar'}</p>
        </div>
      )}
    </div>
  );
}

function StatusPicker({ name, value, onChange, lockAbsent }: { name: string; value: RollStatus; onChange: (status: RollStatus) => void; lockAbsent: boolean }) {
  return (
    <div role="radiogroup" aria-label={`Asistencia de ${name}`} className="inline-flex rounded-xl border border-celeste bg-white p-0.5">
      {ORDER.map((status) => {
        const active = value === status;
        const locked = status === 'AUSENTE' && lockAbsent && !active;
        return (
          <button
            key={status}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={locked}
            title={locked ? 'Marcó con QR: solo el administrador puede quitar esta asistencia' : undefined}
            onClick={() => onChange(status)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${active ? STATUS[status].active : 'text-acero-oscuro hover:bg-fondo'} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {STATUS[status].label}
          </button>
        );
      })}
    </div>
  );
}
