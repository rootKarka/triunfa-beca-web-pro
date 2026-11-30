'use client';
// La asesora completa la pre-matrícula de una solicitud (familia que llegó por la web, WhatsApp,
// en persona o por el asistente). Usa las MISMAS reglas que el formulario público de la web.
// Al guardar: se crea la pre-matrícula vinculada y la solicitud pasa sola a "Pre-matriculada".
import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { z } from 'zod';
import { UserRound, Users } from 'lucide-react';
import { academicStep, fieldErrorsOf, guardianStep, studentStep } from '@/lib/schemas';
import { useCreatePreEnrollmentFromLead, type LeadForPreEnrollment, type PreEnrollmentInput } from '@/lib/panel/leads';
import { ApiError, errorMessage } from '@/lib/panel/client';
import { useCatalog } from '../CatalogProvider';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { SelectInput, TextInput } from '../ui/Field';
import { useToast } from '../ui/Toast';

const schema = z.object({ student: studentStep, academic: academicStep, guardian: guardianStep });

// "Paulo Londra Castillo" → nombres "Paulo", apellidos "Londra" y "Castillo" (se puede corregir).
function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 3) return { firstName: parts[0] ?? '', lastNameFather: parts[1] ?? '', lastNameMother: '' };
  return { firstName: parts.slice(0, -2).join(' '), lastNameFather: parts.at(-2) ?? '', lastNameMother: parts.at(-1) ?? '' };
}

type Who = 'apoderado' | 'alumno';

// DNI y celular: solo números y con su largo exacto (8 y 9), mientras se escribe.
const DIGITS: Record<string, number> = { dni: 8, phone: 9 };
const clean = (name: string, value: string) => (name in DIGITS ? value.replace(/\D/g, '').slice(0, DIGITS[name]) : value);

function initialValues(lead: LeadForPreEnrollment, who: Who): PreEnrollmentInput {
  const contact = { phone: clean('phone', lead.phone), email: lead.email ?? '', dni: clean('dni', lead.dni ?? '') };
  const academic = { levelId: lead.level?.id ?? '', gradeId: '', serviceId: lead.service?.id ?? '', shiftId: '' };
  return who === 'apoderado'
    ? {
        student: { firstName: '', lastNameFather: '', lastNameMother: '', dni: '', birthDate: '', phone: contact.phone, email: lead.email ?? '' },
        academic,
        guardian: { fullName: lead.fullName, ...contact },
      }
    : {
        student: { ...splitName(lead.fullName), birthDate: '', ...contact },
        academic,
        guardian: { fullName: '', dni: '', phone: '', email: '' },
      };
}

export function PreEnrollmentFormDialog({ lead, onClose, onCreated }: { lead: LeadForPreEnrollment; onClose: () => void; onCreated?: (preEnrollmentId: string) => void }) {
  const [who, setWho] = useState<Who | null>(null);
  return (
    <Dialog open onClose={onClose} variant="side" title="Registrar pre-matrícula" description={`Solicitud de ${lead.fullName}`}>
      {who ? (
        <Form lead={lead} who={who} onBack={() => setWho(null)} onClose={onClose} onCreated={onCreated} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm">¿Quién nos escribió? Así colocamos su nombre y celular en el lugar correcto.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ['apoderado', Users, 'Un padre, madre o apoderado', 'Escribió por su hijo o hija.'],
              ['alumno', UserRound, 'El mismo alumno', 'Por ejemplo, un postulante preuniversitario.'],
            ] as const).map(([value, Icon, title, text]) => (
              <button key={value} type="button" onClick={() => setWho(value)} className="rounded-2xl border border-celeste p-4 text-left transition hover:border-acero/60 hover:bg-fondo">
                <Icon aria-hidden="true" className="mb-2 size-5 text-marino" />
                <span className="block font-bold">{title}</span>
                <span className="mt-0.5 block text-xs text-acero-oscuro">{text}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
}

function Form({ lead, who, onBack, onClose, onCreated }: { lead: LeadForPreEnrollment; who: Who; onBack: () => void; onClose: () => void; onCreated?: (id: string) => void }) {
  const { levels, services, shifts } = useCatalog();
  const toast = useToast();
  const create = useCreatePreEnrollmentFromLead();
  const [values, setValues] = useState<PreEnrollmentInput>(() => initialValues(lead, who));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);

  const grades = useMemo(() => levels.find((l) => l.id === values.academic.levelId)?.grades ?? [], [levels, values.academic.levelId]);

  const set = <S extends keyof PreEnrollmentInput>(section: S, field: keyof PreEnrollmentInput[S], value: string) => {
    setValues((v) => ({
      ...v,
      [section]: { ...v[section], [field]: value, ...(section === 'academic' && field === 'levelId' ? { gradeId: '' } : {}) },
    }));
    setErrors((e) => ({ ...e, [`${String(section)}.${String(field)}`]: '' }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrorsOf(parsed.error));
      toast.error('Revisa los campos marcados');
      return;
    }
    try {
      const result = await create.mutateAsync({ leadId: lead.id, body: values });
      setDone(result.id);
      onCreated?.(result.id);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) {
        setErrors(error.fieldErrors);
        toast.error('Revisa los campos marcados');
      } else toast.error(errorMessage(error));
    }
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <p className="rounded-xl border border-exito/25 bg-exito/10 px-4 py-6 text-sm font-semibold text-exito">
          Pre-matrícula registrada. La solicitud pasó a "Pre-matriculada" y ya está en el módulo de Pre-matrículas para aprobarla.
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
          <Link href={`/panel/pre-matriculas?id=${done}`} className="panel-btn panel-btn-primary h-11">Ver pre-matrícula</Link>
        </div>
      </div>
    );
  }

  const field = <S extends keyof PreEnrollmentInput>(section: S, name: keyof PreEnrollmentInput[S] & string, label: string, extra: Record<string, unknown> = {}) => (
    <TextInput
      label={label}
      value={String(values[section][name] ?? '')}
      onChange={(e) => set(section, name, clean(name, e.target.value))}
      error={errors[`${String(section)}.${name}`]}
      {...extra}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <button type="button" onClick={onBack} className="text-xs font-bold text-marino hover:underline">← Cambiar quién nos escribió</button>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Alumno</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {field('student', 'firstName', 'Nombres', { autoComplete: 'off' })}
          {field('student', 'lastNameFather', 'Apellido paterno')}
          {field('student', 'lastNameMother', 'Apellido materno')}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('student', 'dni', 'DNI', { inputMode: 'numeric', maxLength: 8, placeholder: '8 dígitos' })}
          {field('student', 'birthDate', 'Fecha de nacimiento', { type: 'date' })}
          {field('student', 'phone', 'Celular', { inputMode: 'numeric', maxLength: 9, placeholder: '9XXXXXXXX' })}
          {field('student', 'email', 'Correo', { type: 'email', hint: 'Será su usuario de la app. Puede ser el de la familia.' })}
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-celeste pt-5">
        <legend className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Programa</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput label="Nivel" placeholder="Elige el nivel" value={values.academic.levelId} error={errors['academic.levelId']}
            onChange={(e) => set('academic', 'levelId', e.target.value)} options={levels.map((l) => ({ value: l.id, label: l.name }))} />
          <SelectInput label="Grado" placeholder={values.academic.levelId ? 'Elige el grado' : 'Primero elige el nivel'} value={values.academic.gradeId} error={errors['academic.gradeId']}
            disabled={!values.academic.levelId} onChange={(e) => set('academic', 'gradeId', e.target.value)} options={grades.map((g) => ({ value: g.id, label: g.name }))} />
          <SelectInput label="Servicio" placeholder="Elige el servicio" value={values.academic.serviceId} error={errors['academic.serviceId']}
            onChange={(e) => set('academic', 'serviceId', e.target.value)} options={services.map((s) => ({ value: s.id, label: s.name }))} />
          <SelectInput label="Turno" placeholder="Elige el turno" value={values.academic.shiftId} error={errors['academic.shiftId']}
            onChange={(e) => set('academic', 'shiftId', e.target.value)} options={shifts.map((s) => ({ value: s.id, label: `${s.name} (${s.startTime}–${s.endTime})` }))} />
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-celeste pt-5">
        <legend className="mb-1 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Apoderado</legend>
        {field('guardian', 'fullName', 'Nombre completo')}
        <div className="grid gap-4 sm:grid-cols-2">
          {field('guardian', 'dni', 'DNI', { inputMode: 'numeric', maxLength: 8, placeholder: '8 dígitos' })}
          {field('guardian', 'phone', 'Celular', { inputMode: 'numeric', maxLength: 9, placeholder: '9XXXXXXXX' })}
        </div>
        {field('guardian', 'email', 'Correo (opcional)', { type: 'email', hint: 'Si lo pones, el apoderado también tendrá acceso a la app al aprobar.' })}
      </fieldset>

      <p className="text-xs text-acero-oscuro">La familia autorizó el uso de sus datos al atenderla (en persona o por WhatsApp).</p>
      <div className="flex justify-end gap-2 border-t border-celeste pt-4">
        <Button variant="outline" onClick={onClose} disabled={create.isPending}>Cancelar</Button>
        <Button type="submit" loading={create.isPending}>Registrar pre-matrícula</Button>
      </div>
    </form>
  );
}
