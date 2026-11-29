// Campos de formulario del panel con etiqueta, ayuda y mensaje de error accesibles.
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

type FieldProps = { label: string; error?: string; hint?: string; className?: string; children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode };

export function Field({ label, error, hint, className = '', children }: FieldProps) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-sm font-bold text-noche">{label}</label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-acero-oscuro">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-semibold text-alerta">{error}</p>}
    </div>
  );
}

type Common = { label: string; error?: string; hint?: string; className?: string };

export function TextInput({ label, error, hint, className, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, invalid }) => (
        <input id={id} aria-describedby={describedBy} aria-invalid={invalid || undefined} className="panel-input h-11" {...props} />
      )}
    </Field>
  );
}

export function TextArea({ label, error, hint, className, rows = 4, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, invalid }) => (
        <textarea id={id} rows={rows} aria-describedby={describedBy} aria-invalid={invalid || undefined} className="panel-input py-2.5 leading-6" {...props} />
      )}
    </Field>
  );
}

export type Option = { value: string; label: string };

export function SelectInput({ label, error, hint, className, options, placeholder, ...props }: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: Option[]; placeholder?: string }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, invalid }) => (
        <select id={id} aria-describedby={describedBy} aria-invalid={invalid || undefined} className="panel-input h-11" {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

// Selector compacto para barras de filtros (la etiqueta queda solo para lectores de pantalla).
export function FilterSelect({ label, options, allLabel, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: Option[]; allLabel: string }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select className="panel-input h-10 min-w-[9.5rem] pr-8" {...props}>
        <option value="">{allLabel}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
