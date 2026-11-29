'use client';
import { useState } from 'react';
import { CalendarDays, Plus, Trophy, Users } from 'lucide-react';
import { useExams } from '@/lib/panel/exams';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import { formatDay } from '@/lib/panel/labels';
import { useCatalog } from '../CatalogProvider';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { FilterSelect } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows, PageHeader } from '../ui/States';
import { ExamFormDialog } from './ExamFormDialog';
import { ExamDetailView } from './ExamDetailView';

export function ExamsPage() {
  const { values, set } = useUrlFilters(['levelId', 'id'] as const);
  const { levels } = useCatalog();
  const exams = useExams(values.levelId);
  const [creating, setCreating] = useState(false);

  if (values.id) return <ExamDetailView id={values.id} onBack={() => set({ id: null })} />;

  return (
    <div>
      <PageHeader
        title="Simulacros"
        description="Registra los resultados que se corrigen en papel: el puntaje y el ranking se calculan solos."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Nuevo simulacro</Button>}
      />
      <div className="mb-4">
        <FilterSelect label="Nivel" allLabel="Todos los niveles" value={values.levelId} onChange={(e) => set({ levelId: e.target.value })} options={levels.map((l) => ({ value: l.id, label: l.name }))} />
      </div>

      {exams.data ? (
        exams.data.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {exams.data.map((exam) => (
              <li key={exam.id}>
                <button type="button" onClick={() => set({ id: exam.id })} className="panel-card block h-full w-full p-5 text-left transition hover:-translate-y-0.5 hover:border-acero/50">
                  <div className="flex items-start justify-between gap-3">
                    <Badge tone="info">{exam.level.name}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-acero-oscuro"><CalendarDays className="size-3.5" />{formatDay(exam.date)}</span>
                  </div>
                  <p className="mt-3 font-display text-lg font-bold leading-snug">{exam.name}</p>
                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-celeste pt-3 text-sm">
                    <div><dt className="flex items-center gap-1 text-xs text-acero-oscuro"><Users className="size-3" />Rindieron</dt><dd className="font-bold">{exam.participants}</dd></div>
                    <div><dt className="text-xs text-acero-oscuro">Promedio</dt><dd className="font-bold">{exam.average ?? '—'}<span className="font-normal text-acero-oscuro">/{exam.maxScore}</span></dd></div>
                    <div><dt className="flex items-center gap-1 text-xs text-acero-oscuro"><Trophy className="size-3" />Mejor</dt><dd className="font-bold">{exam.best ?? '—'}</dd></div>
                  </dl>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="panel-card"><EmptyState title="Aún no hay simulacros" message="Crea el primero y registra los resultados por curso." action={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Nuevo simulacro</Button>} /></div>
        )
      ) : exams.isPending ? <div className="panel-card"><LoadingRows /></div> : <div className="panel-card"><ErrorState error={exams.error} onRetry={() => exams.refetch()} /></div>}

      <ExamFormDialog open={creating} onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); set({ id }); }} defaultLevelId={values.levelId} />
    </div>
  );
}
