'use client';
import { useState } from 'react';
import { ArrowLeft, Pencil, Trash2, Trophy } from 'lucide-react';
import { useDeleteExam, useExam, useRemoveResult } from '@/lib/panel/exams';
import { errorMessage } from '@/lib/panel/client';
import { formatDay } from '@/lib/panel/labels';
import type { ExamDetail } from '@/lib/panel/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Dialog';
import { Card, EmptyState, ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';
import { usePanelUser } from '../PanelUser';
import { ExamFormDialog } from './ExamFormDialog';
import { ResultForm } from './ResultForm';

export function ExamDetailView({ id, onBack }: { id: string; onBack: () => void }) {
  const exam = useExam(id);
  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-acero-oscuro hover:text-noche">
        <ArrowLeft className="size-4" />Todos los simulacros
      </button>
      {exam.data ? <Detail exam={exam.data} onDeleted={onBack} /> : exam.isPending ? <div className="panel-card"><LoadingRows /></div> : <div className="panel-card"><ErrorState error={exam.error} onRetry={() => exam.refetch()} /></div>}
    </div>
  );
}

function Detail({ exam, onDeleted }: { exam: ExamDetail; onDeleted: () => void }) {
  const toast = useToast();
  const { role } = usePanelUser();
  const removeExam = useDeleteExam();
  const removeResult = useRemoveResult(exam.id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState<string | null>(null); // alumno cuyo resultado se corrige
  const [removing, setRemoving] = useState<{ studentId: string; fullName: string } | null>(null);

  const current = exam.ranking.find((r) => r.studentId === selected) ?? null;

  async function onDeleteExam() {
    try {
      await removeExam.mutateAsync(exam.id);
      toast.success('Simulacro eliminado');
      onDeleted();
    } catch (error) { toast.error(errorMessage(error)); setDeleting(false); }
  }

  async function onRemoveResult() {
    if (!removing) return;
    try {
      await removeResult.mutateAsync(removing.studentId);
      toast.success('Resultado eliminado');
      if (selected === removing.studentId) setSelected(null);
    } catch (error) { toast.error(errorMessage(error)); }
    setRemoving(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><Badge tone="info">{exam.level.name}</Badge><span className="text-sm text-acero-oscuro">{formatDay(exam.date)}</span></div>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{exam.name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="size-4" />Editar</Button>
          {/* El docente registra notas; eliminar un simulacro completo queda para administración y asesoras. */}
          {role !== 'DOCENTE' && <Button variant="ghost" className="text-alerta" onClick={() => setDeleting(true)}><Trash2 className="size-4" />Eliminar</Button>}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Rindieron', String(exam.participants)],
          ['Faltan registrar', String(exam.studentsWithoutResult.length)],
          ['Promedio', exam.average === null ? '—' : `${exam.average} / ${exam.maxScore}`],
          ['Mejor puntaje', exam.best === null ? '—' : String(exam.best)],
        ].map(([label, value]) => (
          <div key={label} className="panel-card p-4"><dt className="text-xs text-acero-oscuro">{label}</dt><dd className="mt-1 font-display text-2xl font-bold">{value}</dd></div>
        ))}
      </dl>

      <div className="grid items-start gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card title="Ranking" caption="Empates comparten puesto. Toca un alumno para corregir su resultado.">
          {exam.ranking.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-y border-celeste bg-fondo text-xs uppercase tracking-wide text-acero-oscuro">
                  <tr><th scope="col" className="w-16 px-5 py-2.5 font-bold">Puesto</th><th scope="col" className="px-3 py-2.5 font-bold">Alumno</th><th scope="col" className="px-3 py-2.5 text-right font-bold">Puntaje</th><th scope="col" className="w-12 px-3 py-2.5"><span className="sr-only">Acciones</span></th></tr>
                </thead>
                <tbody className="divide-y divide-celeste">
                  {exam.ranking.map((r) => (
                    <tr key={r.studentId} className={selected === r.studentId ? 'bg-celeste/40' : 'hover:bg-fondo/70'}>
                      <td className="px-5 py-2.5 font-display font-bold">
                        {r.rank && r.rank <= 3 ? <span className="inline-flex items-center gap-1"><Trophy className={`size-4 ${r.rank === 1 ? 'text-dorado-oscuro' : 'text-gris-azul'}`} />{r.rank}</span> : r.rank ?? '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <button type="button" onClick={() => setSelected(r.studentId)} className="text-left font-semibold hover:underline">{r.fullName}</button>
                        <p className="text-xs text-acero-oscuro">{r.courses.reduce((s, c) => s + c.correct, 0)} de {r.courses.reduce((s, c) => s + c.total, 0)} aciertos</p>
                      </td>
                      <td className="px-3 py-2.5 text-right"><span className="font-bold">{r.score}</span><span className="text-acero-oscuro">/{exam.maxScore}</span></td>
                      <td className="px-3 py-2.5 text-right">
                        <button type="button" onClick={() => setRemoving(r)} aria-label={`Quitar resultado de ${r.fullName}`} className="panel-btn panel-btn-ghost size-8 px-0 text-alerta"><Trash2 className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="Aún no hay resultados" message="Registra el primero con el formulario." />}
        </Card>

        <ResultForm
          key={`${selected ?? 'new'}-${exam.ranking.length}`}
          exam={exam}
          editing={current}
          onCancelEdit={() => setSelected(null)}
          onSaved={() => setSelected(null)}
        />
      </div>

      <ExamFormDialog open={editing} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} exam={exam} />
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={onDeleteExam} loading={removeExam.isPending} danger confirmLabel="Eliminar"
        title="¿Eliminar este simulacro?" message={<>Se borrarán también los <strong>{exam.participants} resultados</strong> registrados. No se puede deshacer.</>} />
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={onRemoveResult} loading={removeResult.isPending} danger confirmLabel="Quitar"
        title="¿Quitar este resultado?" message={removing ? `Se quitará el resultado de ${removing.fullName} y se recalculará el ranking.` : ''} />
    </div>
  );
}
