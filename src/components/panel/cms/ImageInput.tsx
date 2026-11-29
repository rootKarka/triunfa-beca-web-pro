'use client';
// Foto: subir desde la computadora/celular o pegar un link https. Muestra la vista previa.
import { useId, useRef, useState } from 'react';
import { ImagePlus, Link2, Trash2 } from 'lucide-react';
import { thumb, uploadImage, type MediaFolder } from '@/lib/panel/media';
import { errorMessage } from '@/lib/panel/client';
import { Button } from '../ui/Button';

export type ImageValue = { url: string; alt?: string; publicId?: string };

export function ImageInput({ label, value, onChange, folder, withAlt = false, error, required = false }: {
  label: string; value: ImageValue | null; onChange: (value: ImageValue | null) => void;
  folder: MediaFolder; withAlt?: boolean; error?: string; required?: boolean;
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [pasting, setPasting] = useState(false);

  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setProblem('');
    try {
      const uploaded = await uploadImage(file, folder);
      onChange({ url: uploaded.url, publicId: uploaded.publicId, alt: value?.alt ?? '' });
    } catch (e) {
      setProblem(errorMessage(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const shownError = problem || error;

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-bold">{label}{required && <span className="text-alerta"> *</span>}</legend>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="grid aspect-[4/3] w-full shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-gris-azul/60 bg-fondo sm:w-44">
          {value?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb(value.url)} alt={value.alt || 'Vista previa'} className="size-full object-cover" />
          ) : (
            <ImagePlus aria-hidden="true" className="size-7 text-gris-azul" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input ref={fileRef} id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" loading={busy} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-4" />{value?.url ? 'Cambiar foto' : 'Subir foto'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPasting((v) => !v)}><Link2 className="size-4" />Pegar link</Button>
            {value?.url && !required && (
              <Button size="sm" variant="ghost" className="text-alerta" onClick={() => onChange(null)}><Trash2 className="size-4" />Quitar</Button>
            )}
          </div>
          {pasting && (
            <input
              aria-label={`Link de la foto: ${label}`} placeholder="https://..." defaultValue={value?.url ?? ''} className="panel-input h-10"
              onBlur={(e) => { const url = e.target.value.trim(); if (url) onChange({ url, alt: value?.alt ?? '' }); }}
            />
          )}
          {withAlt && value?.url && (
            <label className="block">
              <span className="text-xs font-bold text-acero-oscuro">Descripción de la foto (para accesibilidad y Google)</span>
              <input value={value.alt ?? ''} maxLength={150} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder="Ej.: Alumnos de secundaria en clase de matemática" className="panel-input mt-1 h-10" />
            </label>
          )}
          <p className="text-xs text-acero-oscuro">JPG, PNG o WEBP de hasta 8 MB. Se optimiza sola para celulares.</p>
          {shownError && <p role="alert" className="text-xs font-semibold text-alerta">{shownError}</p>}
        </div>
      </div>
    </fieldset>
  );
}
