'use client';
// Selector visual de íconos (los mismos que acepta la API y dibuja la web).
import { Icon } from '@/components/ui/Icon';

export function IconPicker({ label, value, options, onChange, error }: { label: string; value: string; options: string[]; onChange: (v: string) => void; error?: string }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold">{label}</legend>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-8 gap-1.5 sm:grid-cols-11">
        {options.map((name) => (
          <button
            key={name} type="button" role="radio" aria-checked={value === name} aria-label={name} title={name}
            onClick={() => onChange(name)}
            className={`grid aspect-square place-items-center rounded-lg border transition ${value === name ? 'border-marino bg-marino text-white' : 'border-celeste text-marino hover:bg-fondo'}`}
          >
            <Icon name={name} className="size-4" />
          </button>
        ))}
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-alerta">{error}</p>}
    </fieldset>
  );
}
