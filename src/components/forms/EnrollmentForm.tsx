'use client';

// Pre-matrícula en 3 pasos: estudiante → información académica → apoderado.
// Cada paso se valida antes de avanzar; al final se envía todo junto a la API.
import { useMemo, useRef, useState, useTransition, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CircleCheck, ClipboardCheck, GraduationCap, Loader2, User, Users } from 'lucide-react';
import type { Level, Service, Shift } from '@/lib/types';
import { academicStep, fieldErrorsOf, guardianStep, preEnrollmentSchema, studentStep } from '@/lib/schemas';
import { submitPreEnrollment } from '@/lib/actions/forms';
import { formatTime } from '@/lib/format';
import { ConsentField, SelectField, TextField, focusFirstError, withoutKey } from './fields';

const EMPTY = {
  student: { firstName: '', lastNameFather: '', lastNameMother: '', dni: '', birthDate: '', phone: '', email: '' },
  academic: { levelId: '', gradeId: '', serviceId: '', shiftId: '' },
  guardian: { fullName: '', dni: '', phone: '', email: '' },
  consent: false,
};
type Values = typeof EMPTY;
type Group = 'student' | 'academic' | 'guardian';

const STEPS = [
  { group: 'student' as const, title: 'Datos del estudiante', icon: User },
  { group: 'academic' as const, title: 'Información académica', icon: GraduationCap },
  { group: 'guardian' as const, title: 'Padre o apoderado', icon: Users },
];

// "student.dni" → "pm-student-dni" (id del input)
const fieldId = (path: string) => `pm-${path.replace(/\./g, '-')}`;

// La API puede devolver errores del catálogo sin prefijo ("gradeId"): se ubican en el paso académico.
const ACADEMIC_FIELDS = ['levelId', 'gradeId', 'serviceId', 'shiftId'];
const normalizeKey = (key: string) => (ACADEMIC_FIELDS.includes(key) ? `academic.${key}` : key);
const stepOf = (key: string) => Math.max(0, STEPS.findIndex((s) => key.startsWith(`${s.group}.`)));

export function EnrollmentForm({
  levels, services, shifts, submitLabel,
}: { levels: Level[]; services: Service[]; shifts: Shift[]; submitLabel: string }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const topRef = useRef<HTMLDivElement>(null);

  const grades = useMemo(
    () => levels.find((level) => level.id === values.academic.levelId)?.grades ?? [],
    [levels, values.academic.levelId],
  );

  function set<G extends Group>(group: G, field: keyof Values[G], value: string) {
    setValues((v) => {
      const next = { ...v, [group]: { ...v[group], [field]: value } };
      // Al cambiar de nivel, el grado elegido deja de ser válido.
      if (group === 'academic' && field === 'levelId') next.academic = { ...next.academic, gradeId: '' };
      return next;
    });
    const key = `${group}.${String(field)}`;
    if (errors[key]) setErrors((current) => withoutKey(current, key));
  }

  const err = (group: Group, field: string) => errors[`${group}.${field}`];

  function goTo(index: number) {
    setStep(index);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function validateStep(index: number) {
    const { group } = STEPS[index];
    const schema = { student: studentStep, academic: academicStep, guardian: guardianStep }[group];
    const result = schema.safeParse(values[group]);
    const stepErrors: Record<string, string> = result.success ? {} : fieldErrorsOf(result.error, `${group}.`);
    if (index === STEPS.length - 1 && values.consent !== true) {
      stepErrors.consent = 'Debes aceptar el tratamiento de tus datos personales';
    }
    setErrors(stepErrors);
    focusFirstError(stepErrors, fieldId);
    return Object.keys(stepErrors).length === 0;
  }

  function onNext() {
    if (validateStep(step)) goTo(step + 1);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < STEPS.length - 1) return onNext();
    if (!validateStep(step)) return;

    const parsed = preEnrollmentSchema.safeParse(values);
    if (!parsed.success) {
      const all = fieldErrorsOf(parsed.error);
      setErrors(all);
      goTo(stepOf(Object.keys(all)[0]));
      return;
    }

    setStatus(null);
    startTransition(async () => {
      const result = await submitPreEnrollment(values);
      if (result.ok) {
        setStatus({ ok: true, message: result.message });
        topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const apiErrors = Object.fromEntries(
        Object.entries(result.fieldErrors ?? {}).map(([key, message]) => [normalizeKey(key), message]),
      );
      setErrors(apiErrors);
      setStatus({ ok: false, message: result.message });
      const first = Object.keys(apiErrors)[0];
      if (first) {
        goTo(stepOf(first));
        focusFirstError(apiErrors, fieldId);
      }
    });
  }

  if (status?.ok) {
    return (
      <div ref={topRef} role="status" className="mx-auto flex max-w-2xl flex-col items-center rounded-3xl bg-white p-10 text-center shadow-[0_20px_60px_-30px_rgba(5,38,89,0.5)]">
        <CircleCheck className="size-16 text-[#16a34a]" aria-hidden="true" />
        <p className="mt-4 font-display text-2xl font-bold text-noche">
          ¡Gracias, {values.guardian.fullName.split(' ')[0] || 'familia'}!
        </p>
        <p className="mt-2 max-w-md text-acero-oscuro">{status.message}</p>
        <p className="mt-4 max-w-md text-sm text-acero-oscuro">
          Te escribiremos al <strong className="text-noche">{values.guardian.phone}</strong> para confirmar los datos de{' '}
          <strong className="text-noche">{values.student.firstName}</strong> y darte los siguientes pasos.
        </p>
      </div>
    );
  }

  const isLast = step === STEPS.length - 1;

  return (
    <div ref={topRef} className="mx-auto max-w-3xl scroll-mt-28">
      {/* Progreso */}
      <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Pasos de la pre-matrícula">
        {STEPS.map((s, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li key={s.group} aria-current={current ? 'step' : undefined}>
              <div className={`h-1.5 rounded-full ${done || current ? 'bg-dorado' : 'bg-marino/10'}`} />
              <p className={`mt-2 text-xs font-bold sm:text-sm ${current ? 'text-marino' : 'text-acero-oscuro'}`}>
                <span className="mr-1">Paso {index + 1}</span>
                <span className="hidden sm:inline">· {s.title}</span>
              </p>
            </li>
          );
        })}
      </ol>

      <form
        onSubmit={onSubmit}
        noValidate
        aria-busy={pending}
        className="rounded-3xl bg-white p-6 shadow-[0_20px_60px_-30px_rgba(5,38,89,0.5)] md:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          {(() => {
            const StepIcon = STEPS[step].icon;
            return (
              <span className="grid size-12 place-items-center rounded-full bg-marino text-white">
                <StepIcon className="size-5" aria-hidden="true" />
              </span>
            );
          })()}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-rojo">Paso {step + 1} de 3</p>
            <h3 className="font-display text-xl font-bold text-noche">{STEPS[step].title}</h3>
          </div>
        </div>

        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id={fieldId('student.firstName')} label="Nombres" required autoComplete="given-name"
              value={values.student.firstName} onChange={(e) => set('student', 'firstName', e.target.value)} error={err('student', 'firstName')} />
            <TextField id={fieldId('student.lastNameFather')} label="Apellido paterno" required autoComplete="family-name"
              value={values.student.lastNameFather} onChange={(e) => set('student', 'lastNameFather', e.target.value)} error={err('student', 'lastNameFather')} />
            <TextField id={fieldId('student.lastNameMother')} label="Apellido materno" required
              value={values.student.lastNameMother} onChange={(e) => set('student', 'lastNameMother', e.target.value)} error={err('student', 'lastNameMother')} />
            <TextField id={fieldId('student.dni')} label="DNI" required inputMode="numeric" maxLength={8} placeholder="12345678"
              value={values.student.dni} onChange={(e) => set('student', 'dni', e.target.value.replace(/\D/g, ''))} error={err('student', 'dni')} />
            <TextField id={fieldId('student.birthDate')} label="Fecha de nacimiento" required type="date"
              max={new Date().toISOString().slice(0, 10)}
              value={values.student.birthDate} onChange={(e) => set('student', 'birthDate', e.target.value)} error={err('student', 'birthDate')} />
            <TextField id={fieldId('student.phone')} label="Celular" required inputMode="tel" maxLength={11} placeholder="9XX XXX XXX"
              value={values.student.phone} onChange={(e) => set('student', 'phone', e.target.value)} error={err('student', 'phone')} />
            <TextField id={fieldId('student.email')} label="Correo electrónico" required type="email" className="sm:col-span-2"
              placeholder="estudiante@gmail.com" hint="Será su usuario para la app de Academia Newton."
              value={values.student.email} onChange={(e) => set('student', 'email', e.target.value)} error={err('student', 'email')} />
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField id={fieldId('academic.levelId')} label="Nivel educativo" required
              options={levels.map((l) => ({ value: l.id, label: l.name }))}
              value={values.academic.levelId} onChange={(e) => set('academic', 'levelId', e.target.value)} error={err('academic', 'levelId')} />
            <SelectField id={fieldId('academic.gradeId')} label="Grado / modalidad" required
              placeholder={values.academic.levelId ? 'Selecciona una opción' : 'Primero elige el nivel'}
              disabled={!values.academic.levelId}
              options={grades.map((g) => ({ value: g.id, label: g.name }))}
              value={values.academic.gradeId} onChange={(e) => set('academic', 'gradeId', e.target.value)} error={err('academic', 'gradeId')} />
            <SelectField id={fieldId('academic.serviceId')} label="Servicio" required
              options={services.map((s) => ({ value: s.id, label: s.name }))}
              value={values.academic.serviceId} onChange={(e) => set('academic', 'serviceId', e.target.value)} error={err('academic', 'serviceId')} />
            <SelectField id={fieldId('academic.shiftId')} label="Turno preferido" required
              options={shifts.map((s) => ({ value: s.id, label: `${s.name} (${formatTime(s.startTime)} – ${formatTime(s.endTime)})` }))}
              value={values.academic.shiftId} onChange={(e) => set('academic', 'shiftId', e.target.value)} error={err('academic', 'shiftId')} />
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id={fieldId('guardian.fullName')} label="Nombre completo" required className="sm:col-span-2" autoComplete="name"
              value={values.guardian.fullName} onChange={(e) => set('guardian', 'fullName', e.target.value)} error={err('guardian', 'fullName')} />
            <TextField id={fieldId('guardian.dni')} label="DNI" required inputMode="numeric" maxLength={8} placeholder="12345678"
              value={values.guardian.dni} onChange={(e) => set('guardian', 'dni', e.target.value.replace(/\D/g, ''))} error={err('guardian', 'dni')} />
            <TextField id={fieldId('guardian.phone')} label="Celular" required inputMode="tel" autoComplete="tel" maxLength={11} placeholder="9XX XXX XXX"
              value={values.guardian.phone} onChange={(e) => set('guardian', 'phone', e.target.value)} error={err('guardian', 'phone')} />
            <TextField id={fieldId('guardian.email')} label="Correo electrónico" type="email" autoComplete="email" className="sm:col-span-2"
              placeholder="apoderado@gmail.com" hint="Si lo indicas, también tendrás acceso a la app para seguir el avance."
              value={values.guardian.email} onChange={(e) => set('guardian', 'email', e.target.value)} error={err('guardian', 'email')} />
            <div className="sm:col-span-2">
              <ConsentField id={fieldId('consent')} checked={values.consent}
                onChange={(checked) => {
                  setValues((v) => ({ ...v, consent: checked }));
                  if (errors.consent) setErrors((current) => withoutKey(current, 'consent'));
                }}
                error={errors.consent} />
            </div>
          </div>
        )}

        {status && !status.ok && (
          <p role="alert" className="mt-6 rounded-2xl bg-rojo/10 px-4 py-3 text-sm font-semibold text-rojo">
            {status.message}
          </p>
        )}

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => goTo(step - 1)} disabled={pending}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-marino/25 px-6 py-3 font-bold text-marino hover:bg-celeste/40">
              <ArrowLeft className="size-4" aria-hidden="true" /> Atrás
            </button>
          ) : <span />}

          {/* key distinta en cada botón: si React reutilizara el mismo <button>, al pasar del paso 2 al 3
              cambiaría su type a "submit" en medio del clic y el navegador enviaría el formulario solo. */}
          {isLast ? (
            <button key="submit" type="submit" disabled={pending}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-dorado px-7 py-3.5 font-bold text-noche transition-colors hover:bg-dorado-oscuro disabled:cursor-wait disabled:opacity-70">
              {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ClipboardCheck className="size-5" aria-hidden="true" />}
              {pending ? 'Enviando...' : submitLabel}
            </button>
          ) : (
            <button key="next" type="button" onClick={onNext}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-marino px-7 py-3.5 font-bold text-white transition-colors hover:bg-noche">
              Continuar <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
