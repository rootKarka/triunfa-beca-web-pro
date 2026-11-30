'use client';
// Ingreso de resultados por curso. Pensado para pasar notas del papel rápido:
// al guardar, el formulario queda listo con el siguiente alumno que falta.
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { previewScore, useSaveResult } from '@/lib/panel/exams';
import { ApiError, errorMessage } from '@/lib/panel/client';
import type { ExamDetail } from '@/lib/panel/types';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';

type Row = { course: string; correct: string; total: string };
type Ranked = ExamDetail['ranking'][number];

const toRows = (courses: { course: string; correct?: number; total: number }[]): Row[] =>
  courses.map((c) => ({ course: c.course, correct: c.correct === undefined ? '' : String(c.correct), total: String(c.total) }));

function validate(rows: Row[]) {
  const errors: Record<number, string> = {};
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const correct = Number(r.correct);
    const total = Number(r.total);
    const name = r.course.trim();
    if (name.length < 2) errors[i] = 'Escribe el curso';
    else if (seen.has(name.toLowerCase())) errors[i] = 'Curso repetido';
    else if (r.correct === '' || !Number.isInteger(correct) || correct < 0) errors[i] = 'Aciertos inválidos';
    else if (!Number.isInteger(total) || total < 1 || total > 100) errors[i] = 'Preguntas: de 1 a 100';
    else if (correct > total) errors[i] = 'Más aciertos que preguntas';
    seen.add(name.toLowerCase());
  });
  return errors;
}

export function ResultForm({ exam, editing, onCancelEdit, onSaved }: { exam: ExamDetail; editing: Ranked | null; onCancelEdit: () => void; onSaved: () => void }) {
  const toast = useToast();
  const save = useSaveResult(exam.id);
  const [studentId, setStudentId] = useState(editing?.studentId ?? exam.studentsWithoutResult[0]?.id ?? '');
  const [rows, setRows] = useState<Row[]>(() => (editing ? toRows(editing.courses) : toRows(exam.courseTemplate)));
  const [errors, setErrors] = useState<Record<number, string>>({});

  const parsed = rows.map((r) => ({ course: r.course.trim(), correct: Number(r.correct || 0), total: Number(r.total || 0) }));
  const preview = previewScore(parsed, exam.maxScore);
  // Aviso inmediato mientras se escribe: los aciertos nunca pueden superar las preguntas del curso.
  const over = rows.map((r) => (r.correct !== '' && r.total !== '' && Number(r.correct) > Number(r.total) ? `Máximo ${r.total} aciertos: el curso tiene ${r.total} preguntas` : ''));
  const hasOver = over.some(Boolean);
  const rowError = (i: number) => errors[i] || over[i];
  const update = (i: number, patch: Partial<Row>) => {
    setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setErrors((e) => { const { [i]: _removed, ...rest } = e; return rest; });
  };

  async function submit() {
    const found = validate(rows);
    setErrors(found);
    if (!studentId) { toast.error('Elige al alumno'); return; }
    if (!rows.length) { toast.error('Agrega al menos un curso'); return; }
    if (Object.keys(found).length) { toast.error('Revisa los cursos marcados'); return; }
    try {
      const result = await save.mutateAsync({ studentId, courses: parsed });
      toast.success(`Guardado: ${result.saved?.fullName ?? 'alumno'} · ${result.saved?.score ?? preview} puntos · puesto ${result.saved?.rank ?? '—'}`);
      onSaved(); // el padre vuelve a montar el formulario con el siguiente alumno
    } catch (error) {
      toast.error(error instanceof ApiError && error.code === 'VALIDATION_ERROR' ? 'Revisa los datos de los cursos.' : errorMessage(error));
    }
  }

  const noneLeft = !editing && exam.studentsWithoutResult.length === 0;

  return (
    <section className="panel-card p-5 sm:p-6" aria-labelledby="result-form-title">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="result-form-title" className="font-display text-lg font-bold">{editing ? 'Corregir resultado' : 'Registrar resultado'}</h2>
          <p className="mt-0.5 text-xs text-acero-oscuro">Aciertos por curso, tal como figuran en la hoja corregida.</p>
        </div>
        {editing && <Button size="sm" variant="ghost" onClick={onCancelEdit}>Cancelar</Button>}
      </div>

      {noneLeft ? (
        <p className="rounded-xl bg-exito/10 px-4 py-6 text-center text-sm font-semibold text-exito">Todos los alumnos matriculados en {exam.level.name} ya tienen resultado. Para corregir uno, tócalo en el ranking.</p>
      ) : (
        <div className="space-y-4">
          {editing ? (
            <p className="rounded-xl bg-fondo px-4 py-3 text-sm font-bold">{editing.fullName}</p>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-sm font-bold">Alumno</span>
              <select className="panel-input h-11" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                {exam.studentsWithoutResult.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
              </select>
              <span className="block text-xs text-acero-oscuro">Faltan {exam.studentsWithoutResult.length} alumnos de {exam.level.name}.</span>
            </label>
          )}

          <div>
            <div className="mb-1.5 grid grid-cols-[1fr_76px_76px_32px] gap-2 text-xs font-bold text-acero-oscuro">
              <span>Curso</span><span>Aciertos</span><span>Preguntas</span><span />
            </div>
            <ul className="space-y-2">
              {rows.map((row, i) => (
                <li key={i}>
                  <div className="grid grid-cols-[1fr_76px_76px_32px] items-center gap-2">
                    <input aria-label={`Curso ${i + 1}`} value={row.course} maxLength={60} onChange={(e) => update(i, { course: e.target.value })} className="panel-input h-10" aria-invalid={Boolean(rowError(i)) || undefined} />
                    <input aria-label={`Aciertos en ${row.course || `curso ${i + 1}`}`} value={row.correct} inputMode="numeric" onChange={(e) => update(i, { correct: e.target.value.replace(/\D/g, '').slice(0, 3) })} className="panel-input h-10 text-center" aria-invalid={Boolean(rowError(i)) || undefined} />
                    <input aria-label={`Preguntas de ${row.course || `curso ${i + 1}`}`} value={row.total} inputMode="numeric" onChange={(e) => update(i, { total: e.target.value.replace(/\D/g, '').slice(0, 3) })} className="panel-input h-10 text-center" aria-invalid={Boolean(rowError(i)) || undefined} />
                    <button type="button" onClick={() => { setRows((list) => list.filter((_, j) => j !== i)); setErrors({}); }} aria-label={`Quitar ${row.course || 'curso'}`} className="panel-btn panel-btn-ghost size-8 px-0"><X className="size-4" /></button>
                  </div>
                  {rowError(i) && <p role="alert" className="mt-1 text-xs font-semibold text-alerta">{rowError(i)}</p>}
                </li>
              ))}
            </ul>
            {rows.length < 20 && (
              <button type="button" onClick={() => setRows((list) => [...list, { course: '', correct: '', total: '10' }])} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-marino hover:underline">
                <Plus className="size-4" />Agregar curso
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-celeste pt-4">
            {hasOver ? (
              <p className="text-sm font-semibold text-alerta" aria-live="polite">Corrige los aciertos marcados</p>
            ) : (
              <p className="text-sm" aria-live="polite">Puntaje: <span className="font-display text-2xl font-bold">{preview}</span><span className="text-acero-oscuro"> / {exam.maxScore}</span></p>
            )}
            <Button onClick={submit} loading={save.isPending} disabled={hasOver}>{editing ? 'Guardar corrección' : 'Guardar resultado'}</Button>
          </div>
        </div>
      )}
    </section>
  );
}
