'use client';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Smartphone } from 'lucide-react';
import { api } from '@/lib/panel/client';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import type { EnrollmentStatus, StudentListItem } from '@/lib/panel/types';
import { useCatalog } from '../CatalogProvider';
import { Badge } from '../ui/Badge';
import { FilterSelect } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows, PageHeader, Pagination } from '../ui/States';
import { StudentDetailPanel } from './StudentDetailPanel';

export const ENROLLMENT_STATUS: Record<EnrollmentStatus, { label: string; tone: 'exito' | 'neutro' | 'info' }> = {
  ACTIVA: { label: 'Activa', tone: 'exito' },
  RETIRADA: { label: 'Retirado', tone: 'neutro' },
  FINALIZADA: { label: 'Finalizada', tone: 'info' },
};

// Asistencia: verde ≥ 85 %, ámbar 70–84 %, rojo < 70 % (siempre con el número, no solo el color).
const attendanceTone = (rate: number) => (rate >= 85 ? 'exito' : rate >= 70 ? 'aviso' : 'alerta');

export function StudentsPage() {
  const { values, set } = useUrlFilters(['q', 'levelId', 'shiftId', 'status', 'page', 'id'] as const);
  const { levels, shifts } = useCatalog();
  const [search, setSearch] = useState(values.q);

  useEffect(() => setSearch(values.q), [values.q]);
  useEffect(() => {
    if (search.trim() === values.q) return;
    const t = setTimeout(() => set({ q: search.trim() || null }), 350);
    return () => clearTimeout(t);
  }, [search, values.q, set]);

  const query = {
    q: values.q || undefined, levelId: values.levelId || undefined, shiftId: values.shiftId || undefined,
    status: values.status || undefined, page: Number(values.page) || 1, limit: 20,
  };
  const list = useQuery({
    queryKey: ['students', 'list', query],
    queryFn: () => api.page<StudentListItem>('admin/students', query),
    placeholderData: (prev) => prev,
  });

  return (
    <div>
      <PageHeader title="Alumnos" description="Matriculados en la academia, con su asistencia de los últimos 30 días y su último simulacro." />

      <div className="panel-card mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="relative w-full sm:w-72 sm:flex-none">
          <span className="sr-only">Buscar por nombre o DNI</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nombre o DNI" className="panel-input h-10 pl-9" />
        </label>
        <div className="flex min-w-0 flex-wrap gap-2 sm:flex-1">
          <FilterSelect label="Nivel" allLabel="Todos los niveles" value={values.levelId} onChange={(e) => set({ levelId: e.target.value })} options={levels.map((l) => ({ value: l.id, label: l.name }))} />
          <FilterSelect label="Turno" allLabel="Todos los turnos" value={values.shiftId} onChange={(e) => set({ shiftId: e.target.value })} options={shifts.map((s) => ({ value: s.id, label: s.name }))} />
          <FilterSelect label="Matrícula" allLabel="Toda matrícula" value={values.status} onChange={(e) => set({ status: e.target.value })}
            options={Object.entries(ENROLLMENT_STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        </div>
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
                      <th scope="col" className="px-3 py-3 font-bold">Asistencia (30 días)</th>
                      <th scope="col" className="px-3 py-3 font-bold">Último simulacro</th>
                      <th scope="col" className="px-5 py-3 font-bold">App</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-celeste">
                    {list.data.data.map((s) => (
                      <tr key={s.id} className="cursor-pointer hover:bg-fondo/70" onClick={() => set({ id: s.id })}>
                        <td className="px-5 py-3.5">
                          <button type="button" onClick={(e) => { e.stopPropagation(); set({ id: s.id }); }} className="text-left font-bold hover:underline">{s.fullName}</button>
                          <p className="text-xs text-acero-oscuro">DNI {s.dni}</p>
                        </td>
                        <td className="px-3 py-3.5">
                          {s.enrollment ? (
                            <>
                              {s.enrollment.level.name} · {s.enrollment.grade}
                              <p className="flex items-center gap-1.5 text-xs text-acero-oscuro">
                                {s.enrollment.period}
                                {s.enrollment.status !== 'ACTIVA' && <Badge tone={ENROLLMENT_STATUS[s.enrollment.status].tone}>{ENROLLMENT_STATUS[s.enrollment.status].label}</Badge>}
                              </p>
                            </>
                          ) : <span className="text-acero-oscuro">Sin matrícula</span>}
                        </td>
                        <td className="px-3 py-3.5">{s.enrollment?.shift ?? '—'}</td>
                        <td className="px-3 py-3.5">
                          {s.attendanceRate === null ? <span className="text-acero-oscuro">—</span> : <Badge tone={attendanceTone(s.attendanceRate)}>{s.attendanceRate}%</Badge>}
                        </td>
                        <td className="px-3 py-3.5">
                          {s.lastExam ? (
                            <span><span className="font-bold">{s.lastExam.score}</span><span className="text-acero-oscuro"> / {s.lastExam.maxScore}</span>{s.lastExam.rank && <span className="ml-2 text-xs text-acero-oscuro">puesto {s.lastExam.rank}</span>}</span>
                          ) : <span className="text-acero-oscuro">—</span>}
                        </td>
                        <td className="px-5 py-3.5">
                          {s.hasAppAccess ? <span className="inline-flex items-center gap-1 text-xs font-bold text-exito"><Smartphone className="size-3.5" />Activa</span> : <span className="text-xs text-acero-oscuro">Sin acceso</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={list.data.meta.page} totalPages={list.data.meta.totalPages} total={list.data.meta.total} onChange={(page) => set({ page: String(page) })} />
            </>
          ) : <EmptyState title="Sin resultados" message="Prueba con otro nombre o quita los filtros." />
        ) : list.isPending ? <LoadingRows /> : <ErrorState error={list.error} onRetry={() => list.refetch()} />}
      </div>

      <StudentDetailPanel id={values.id || null} onClose={() => set({ id: null })} />
    </div>
  );
}
