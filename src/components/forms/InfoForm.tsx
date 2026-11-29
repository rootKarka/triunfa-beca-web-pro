'use client';

// Formulario "¿Quieres más información?" → crea una solicitud (lead) en el CRM.
import { useEffect, useState, useTransition, type FormEvent } from 'react';
import { CircleCheck, Loader2, Send } from 'lucide-react';
import type { Level, Service } from '@/lib/types';
import { fieldErrorsOf, leadSchema } from '@/lib/schemas';
import { submitLead } from '@/lib/actions/forms';
import { ConsentField, SelectField, TextAreaField, TextField, focusFirstError, newKey, withoutKey } from './fields';
import { LEVEL_EVENT } from './LevelLink';

const EMPTY = { fullName: '', dni: '', phone: '', email: '', levelId: '', serviceId: '', message: '', consent: false };
type Values = typeof EMPTY;

const fieldId = (field: string) => `lead-${field}`;

export function InfoForm({ levels, services, submitLabel }: { levels: Level[]; services: Service[]; submitLabel: string }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);
  const [pending, startTransition] = useTransition();

  // Nivel preseleccionado: desde la URL (?nivel=secundaria) o desde las tarjetas de niveles.
  useEffect(() => {
    const select = (slug: string | null) => {
      const level = levels.find((l) => l.slug === slug);
      if (level) setValues((v) => ({ ...v, levelId: level.id }));
    };
    select(new URLSearchParams(window.location.search).get('nivel'));
    const onLevel = (event: Event) => select((event as CustomEvent<string>).detail);
    window.addEventListener(LEVEL_EVENT, onLevel);
    return () => window.removeEventListener(LEVEL_EVENT, onLevel);
  }, [levels]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((current) => withoutKey(current, key));
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    const parsed = leadSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = fieldErrorsOf(parsed.error);
      setErrors(fieldErrors);
      focusFirstError(fieldErrors, fieldId);
      return;
    }

    startTransition(async () => {
      const result = await submitLead(values, idempotencyKey);
      if (result.ok) {
        setStatus({ ok: true, message: result.message });
        setValues(EMPTY);
        setErrors({});
        setIdempotencyKey(newKey()); // el siguiente envío es una solicitud nueva
      } else {
        setErrors(result.fieldErrors ?? {});
        setStatus({ ok: false, message: result.message });
        if (result.fieldErrors) focusFirstError(result.fieldErrors, fieldId);
      }
    });
  }

  if (status?.ok) {
    return (
      <div role="status" className="flex flex-col items-center rounded-3xl bg-white p-10 text-center shadow-[0_20px_60px_-30px_rgba(5,38,89,0.5)]">
        <CircleCheck className="size-14 text-[#16a34a]" aria-hidden="true" />
        <p className="mt-4 font-display text-2xl font-bold text-noche">¡Solicitud enviada!</p>
        <p className="mt-2 max-w-sm text-acero-oscuro">{status.message}</p>
        <button
          type="button"
          onClick={() => setStatus(null)}
          className="mt-6 rounded-full border border-marino/25 px-5 py-2.5 text-sm font-bold text-marino hover:bg-celeste/40"
        >
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={pending}
      className="grid gap-5 rounded-3xl bg-white p-6 shadow-[0_20px_60px_-30px_rgba(5,38,89,0.5)] sm:grid-cols-2 md:p-8"
    >
      <TextField
        id={fieldId('fullName')} label="Nombres y apellidos" required className="sm:col-span-2"
        autoComplete="name" placeholder="Ej. Ana Quispe Ramos"
        value={values.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName}
      />
      <TextField
        id={fieldId('dni')} label="DNI" inputMode="numeric" maxLength={8} placeholder="12345678"
        value={values.dni} onChange={(e) => set('dni', e.target.value.replace(/\D/g, ''))} error={errors.dni}
      />
      <TextField
        id={fieldId('phone')} label="Celular" required inputMode="tel" autoComplete="tel" maxLength={11} placeholder="9XX XXX XXX"
        value={values.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone}
      />
      <TextField
        id={fieldId('email')} label="Correo electrónico" type="email" autoComplete="email" className="sm:col-span-2"
        placeholder="tucorreo@gmail.com"
        value={values.email} onChange={(e) => set('email', e.target.value)} error={errors.email}
      />
      <SelectField
        id={fieldId('levelId')} label="Nivel educativo"
        options={levels.map((l) => ({ value: l.id, label: l.name }))}
        value={values.levelId} onChange={(e) => set('levelId', e.target.value)} error={errors.levelId}
      />
      <SelectField
        id={fieldId('serviceId')} label="Servicio de interés"
        options={services.map((s) => ({ value: s.id, label: s.name }))}
        value={values.serviceId} onChange={(e) => set('serviceId', e.target.value)} error={errors.serviceId}
      />
      <TextAreaField
        id={fieldId('message')} label="Mensaje" className="sm:col-span-2" maxLength={1000}
        placeholder="Cuéntanos qué necesitas..."
        value={values.message} onChange={(e) => set('message', e.target.value)} error={errors.message}
      />
      <div className="sm:col-span-2">
        <ConsentField id={fieldId('consent')} checked={values.consent} onChange={(v) => set('consent', v)} error={errors.consent} />
      </div>

      {status && !status.ok && (
        <p role="alert" className="rounded-2xl bg-rojo/10 px-4 py-3 text-sm font-semibold text-rojo sm:col-span-2">
          {status.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-marino px-6 py-3.5 font-bold text-white transition-colors hover:bg-noche disabled:cursor-wait disabled:opacity-70 sm:col-span-2"
      >
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
        {pending ? 'Enviando...' : submitLabel}
      </button>
    </form>
  );
}
