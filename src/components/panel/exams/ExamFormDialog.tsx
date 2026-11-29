'use client';
// Crear o editar un simulacro (nombre, fecha, nivel y puntaje máximo).
import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { useSaveExam } from '@/lib/panel/exams';
import { ApiError, errorMessage } from '@/lib/panel/client';
import type { ExamListItem } from '@/lib/panel/types';
import { useCatalog } from '../CatalogProvider';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { SelectInput, TextInput } from '../ui/Field';
import { useToast } from '../ui/Toast';

// Mismas reglas que la API (exams.routes.js).
const schema = z.object({
  name: z.string().trim().min(3, 'Escribe el nombre del simulacro').max(120, 'Máximo 120 caracteres'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige la fecha'),
  levelId: z.string().uuid('Elige el nivel'),
  maxScore: z.coerce.number({ message: 'Escribe un número' }).positive('Debe ser mayor que 0').max(2000, 'Máximo 2000'),
});

const todayInPeru = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());

export function ExamFormDialog({ open, onClose, onSaved, exam, defaultLevelId }: {
  open: boolean; onClose: () => void; onSaved: (id: string) => void; exam?: ExamListItem; defaultLevelId?: string;
}) {
  const { levels } = useCatalog();
  const save = useSaveExam();
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const close = () => { setErrors({}); onClose(); };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    try {
      const saved = await save.mutateAsync({ ...parsed.data, id: exam?.id });
      toast.success(exam ? 'Simulacro actualizado' : 'Simulacro creado. Ya puedes registrar resultados.');
      setErrors({});
      onSaved(saved.id);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      else toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog open={open} onClose={close} title={exam ? 'Editar simulacro' : 'Nuevo simulacro'}>
      {open && (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextInput label="Nombre" name="name" defaultValue={exam?.name} placeholder="Simulacro N.° 6 — Tipo UNU" error={errors.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Fecha" name="date" type="date" defaultValue={exam?.date ?? todayInPeru()} error={errors.date} />
            <TextInput label="Puntaje máximo" name="maxScore" type="number" inputMode="decimal" min={1} max={2000} step="any" defaultValue={exam?.maxScore ?? 100} error={errors.maxScore}
              hint={exam ? 'Si lo cambias, se recalculan los puntajes ya registrados.' : undefined} />
          </div>
          <SelectInput label="Nivel" name="levelId" defaultValue={exam?.level.id ?? defaultLevelId ?? ''} placeholder="Elige el nivel" options={levels.map((l) => ({ value: l.id, label: l.name }))} error={errors.levelId}
            hint="Define qué alumnos pueden rendirlo y la lista de cursos sugerida." />
          <div className="flex justify-end gap-2 border-t border-celeste pt-4">
            <Button variant="outline" onClick={close} disabled={save.isPending}>Cancelar</Button>
            <Button type="submit" loading={save.isPending}>{exam ? 'Guardar cambios' : 'Crear simulacro'}</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
