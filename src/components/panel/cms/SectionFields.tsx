'use client';
// Formulario generado desde la definición de campos de la API (api/src/modules/cms/sections/fields.js).
// Soporta: text, textarea, url, button, icon, image y list (listas con sus propios campos).
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { IconPicker } from './IconPicker';
import { ImageInput, type ImageValue } from './ImageInput';

export type FieldDef = {
  type: 'text' | 'textarea' | 'url' | 'button' | 'icon' | 'image' | 'list';
  label: string;
  required?: boolean;
  max?: number;
  min?: number;
  placeholder?: string;
  options?: string[];
  itemLabel?: string;
  fields?: Record<string, FieldDef>;
  fixedHref?: string; // botones: destino fijo definido por la API (no se edita)
};

// Destinos de los botones en palabras simples.
const DESTINATIONS: Record<string, string> = {
  '#matricula': 'al formulario "Inicia tu matrícula"',
  '#informes': 'al formulario "¿Quieres más información?"',
  '#contacto': 'a la sección de contacto',
  '#beca18': 'a la sección Beca 18',
  '#niveles': 'a la sección de niveles',
  '#horarios': 'a la sección de horarios',
};
const describeHref = (href?: string) => (href ? DESTINATIONS[href] ?? `a ${href}` : 'a su sección');
export type Fields = Record<string, FieldDef>;
type Value = Record<string, unknown>;
type Errors = Record<string, string>;

export function emptyValue(field: FieldDef): unknown {
  switch (field.type) {
    case 'list': return [];
    case 'image': return null;
    case 'button': return { label: '', href: '' };
    case 'icon': return field.options?.[0] ?? '';
    default: return '';
  }
}

export const emptyItem = (fields: Fields) => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, emptyValue(f)]));

// Antes de enviar: un botón opcional vacío se envía como null (la API lo toma como "sin botón").
export function cleanForApi(fields: Fields, value: Value): Value {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => {
      const v = value[key];
      if (field.type === 'list') return [key, (Array.isArray(v) ? v : []).map((item) => cleanForApi(field.fields ?? {}, item as Value))];
      if (field.type === 'button') {
        // Solo se edita el texto; el destino lo fija la API. Botón opcional sin texto = sin botón.
        const b = (v ?? {}) as { label?: string; href?: string };
        return [key, !field.required && !b.label?.trim() ? null : { label: b.label ?? '', href: field.fixedHref ?? b.href ?? '' }];
      }
      if (field.type === 'image' && v && typeof v === 'object' && !(v as ImageValue).url) return [key, null];
      return [key, v ?? (field.type === 'image' ? null : '')];
    }),
  );
}

function Counter({ value, max }: { value: string; max?: number }) {
  if (!max) return null;
  return <span className={`text-[11px] ${value.length > max ? 'font-bold text-alerta' : 'text-acero-oscuro'}`}>{value.length}/{max}</span>;
}

export function SectionFields({ fields, value, onChange, errors, path = '' }: { fields: Fields; value: Value; onChange: (v: Value) => void; errors: Errors; path?: string }) {
  const set = (key: string, v: unknown) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-5">
      {Object.entries(fields).map(([key, field]) => {
        const p = path ? `${path}.${key}` : key;
        const error = errors[p];
        const current = value[key];
        const inputId = `f-${p.replace(/\./g, '-')}`;
        const label = <span className="text-sm font-bold">{field.label}{field.required && <span className="text-alerta"> *</span>}</span>;

        switch (field.type) {
          case 'text':
          case 'url':
          case 'textarea': {
            const text = typeof current === 'string' ? current : '';
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2"><label htmlFor={inputId}>{label}</label><Counter value={text} max={field.max} /></div>
                {field.type === 'textarea' ? (
                  <textarea id={inputId} rows={3} value={text} placeholder={field.placeholder} onChange={(e) => set(key, e.target.value)} aria-invalid={Boolean(error) || undefined} className="panel-input py-2.5 leading-6" />
                ) : (
                  <input id={inputId} type={field.type === 'url' ? 'url' : 'text'} value={text} placeholder={field.placeholder ?? (field.type === 'url' ? 'https://...' : undefined)} onChange={(e) => set(key, e.target.value)} aria-invalid={Boolean(error) || undefined} className="panel-input h-11" />
                )}
                {error && <p className="text-xs font-semibold text-alerta">{error}</p>}
              </div>
            );
          }
          case 'button': {
            const b = (current ?? { label: '', href: '' }) as { label: string; href: string };
            const buttonError = error || errors[`${p}.label`] || errors[`${p}.href`];
            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2"><label htmlFor={inputId}>{label}</label><Counter value={b.label ?? ''} max={40} /></div>
                <input id={inputId} value={b.label ?? ''} maxLength={40} placeholder={field.required ? 'Texto del botón' : 'Texto del botón (déjalo vacío para no mostrarlo)'}
                  onChange={(e) => set(key, { ...b, label: e.target.value })} className="panel-input h-11" aria-invalid={Boolean(buttonError) || undefined} />
                <p className="text-xs text-acero-oscuro">Lleva {describeHref(field.fixedHref ?? b.href)}.</p>
                {buttonError && <p className="text-xs font-semibold text-alerta">{buttonError}</p>}
              </div>
            );
          }
          case 'icon':
            return <IconPicker key={key} label={field.label} value={String(current ?? '')} options={field.options ?? []} onChange={(v) => set(key, v)} error={error} />;
          case 'image':
            return (
              <ImageInput key={key} label={field.label} folder="secciones" withAlt required={field.required}
                value={(current as ImageValue | null) ?? null} onChange={(v) => set(key, v)} error={error || errors[`${p}.url`]} />
            );
          case 'list': {
            const items = (Array.isArray(current) ? current : []) as Value[];
            const max = field.max ?? 10;
            const move = (i: number, d: number) => {
              const next = [...items];
              [next[i], next[i + d]] = [next[i + d], next[i]];
              set(key, next);
            };
            return (
              <fieldset key={key} className="space-y-3">
                <legend className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold">{field.label}</span>
                  <span className="text-xs text-acero-oscuro">{items.length} de {max}</span>
                </legend>
                {items.map((item, i) => (
                  <div key={i} className="rounded-xl border border-celeste bg-fondo/50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">{field.itemLabel ?? 'Elemento'} {i + 1}</p>
                      <div className="flex gap-1">
                        <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir" className="panel-btn panel-btn-ghost size-8 px-0"><ArrowUp className="size-4" /></button>
                        <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Bajar" className="panel-btn panel-btn-ghost size-8 px-0"><ArrowDown className="size-4" /></button>
                        <button type="button" disabled={items.length <= (field.min ?? 0)} onClick={() => set(key, items.filter((_, j) => j !== i))} aria-label={`Quitar ${field.itemLabel ?? 'elemento'} ${i + 1}`} className="panel-btn panel-btn-ghost size-8 px-0 text-alerta"><Trash2 className="size-4" /></button>
                      </div>
                    </div>
                    <SectionFields fields={field.fields ?? {}} value={item} errors={errors} path={`${p}.${i}`} onChange={(v) => set(key, items.map((it, j) => (j === i ? v : it)))} />
                  </div>
                ))}
                {items.length < max && (
                  <button type="button" onClick={() => set(key, [...items, emptyItem(field.fields ?? {})])} className="inline-flex items-center gap-1 text-sm font-bold text-marino hover:underline">
                    <Plus className="size-4" />Agregar {(field.itemLabel ?? 'elemento').toLowerCase()}
                  </button>
                )}
                {error && <p className="text-xs font-semibold text-alerta">{error}</p>}
              </fieldset>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
