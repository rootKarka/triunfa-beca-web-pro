'use client';

// Campos de formulario accesibles: etiqueta asociada, error anunciado al lector de pantalla y estado inválido.
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const base =
  'w-full rounded-2xl border bg-white px-4 py-3 text-base text-noche placeholder:text-noche/35 transition-colors focus:outline-none focus:ring-4 disabled:opacity-60';
const ok = 'border-marino/20 focus:border-marino focus:ring-celeste';
const bad = 'border-rojo focus:border-rojo focus:ring-rojo/15';

type Common = { id: string; label: string; error?: string; required?: boolean; hint?: string; className?: string };

function Wrapper({ id, label, error, required, hint, className = '', children }: Common & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-noche">
        {label}
        {required ? <span className="text-rojo"> *</span> : <span className="font-normal text-acero-oscuro"> (opcional)</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-rojo">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-acero-oscuro">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  id, label, error, required, hint, className, ...input
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>) {
  return (
    <Wrapper id={id} label={label} error={error} required={required} hint={hint} className={className}>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={`${base} ${error ? bad : ok}`}
        {...input}
      />
    </Wrapper>
  );
}

export function SelectField({
  id, label, error, required, hint, className, placeholder = 'Selecciona una opción', options, ...select
}: Common & { placeholder?: string; options: { value: string; label: string }[] } & Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    'id' | 'className'
  >) {
  return (
    <Wrapper id={id} label={label} error={error} required={required} hint={hint} className={className}>
      <select
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={`${base} ${error ? bad : ok} appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%23052659'%20stroke-width='2'%3E%3Cpath%20d='m6%209%206%206%206-6'/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_14px_center] bg-no-repeat pr-11`}
        {...select}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function TextAreaField({
  id, label, error, required, hint, className, ...textarea
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'>) {
  return (
    <Wrapper id={id} label={label} error={error} required={required} hint={hint} className={className}>
      <textarea
        id={id}
        name={id}
        rows={4}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, hint)}
        className={`${base} ${error ? bad : ok} resize-y`}
        {...textarea}
      />
    </Wrapper>
  );
}

export function ConsentField({ id, checked, onChange, error }: {
  id: string; checked: boolean; onChange: (checked: boolean) => void; error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-noche/85">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 accent-marino"
        />
        <span>
          Acepto la{' '}
          <a href="/privacidad" target="_blank" className="font-semibold text-marino underline">
            política de privacidad
          </a>{' '}
          y que Academia Newton me contacte para darme información.
        </span>
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}
    </div>
  );
}

// Lleva el foco al primer campo con error, para que el usuario (y el lector de pantalla) lo note.
export function focusFirstError(errors: Record<string, string>, toId: (field: string) => string = (f) => f) {
  const first = Object.keys(errors)[0];
  if (!first) return;
  requestAnimationFrame(() => document.getElementById(toId(first))?.focus());
}

// Clave de idempotencia: un id único por intento de envío (evita duplicados por doble clic o reintento).
export const newKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Copia de un objeto sin una clave (para limpiar el error de un campo cuando el usuario lo corrige).
export function withoutKey(record: Record<string, string>, key: string) {
  const copy = { ...record };
  delete copy[key];
  return copy;
}
