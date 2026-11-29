'use client';
// Secciones de la página principal: mostrar/ocultar, ordenar y editar sus textos y fotos.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/panel/client';
import { timeAgo } from '@/lib/panel/labels';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';
import { cleanForApi, SectionFields, type Fields } from './SectionFields';

export type Section = {
  key: string; label: string; description?: string; dataSource?: string | null; kind?: 'section' | 'meta' | 'widget';
  fields: Fields; isVisible: boolean; sortOrder: number; content: Record<string, unknown>; updatedAt: string | null;
};

const KEY = ['cms', 'sections'];
const PUBLISH_NOTE = 'Los cambios se publican en la web en unos segundos.';

export function SectionsManager() {
  const client = useQueryClient();
  const toast = useToast();
  const sections = useQuery({ queryKey: KEY, queryFn: () => api.get<Section[]>('admin/cms/sections') });
  const [editing, setEditing] = useState<Section | null>(null);

  const visibility = useMutation({
    mutationFn: ({ key, isVisible }: { key: string; isVisible: boolean }) => api.patch<Section>(`admin/cms/sections/${key}`, { isVisible }),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
  const reorder = useMutation({
    mutationFn: (keys: string[]) => api.put<Section[]>('admin/cms/sections/order', { keys }),
    onSuccess: (data) => client.setQueryData(KEY, data),
  });

  if (!sections.data) return sections.isPending ? <div className="panel-card"><LoadingRows /></div> : <div className="panel-card"><ErrorState error={sections.error} onRetry={() => sections.refetch()} /></div>;

  const page = sections.data.filter((s) => !s.kind || s.kind === 'section');
  const others = sections.data.filter((s) => s.kind === 'meta' || s.kind === 'widget');

  async function move(index: number, delta: number) {
    const keys = page.map((s) => s.key);
    [keys[index], keys[index + delta]] = [keys[index + delta], keys[index]];
    try {
      await reorder.mutateAsync(keys);
      toast.success(`Orden actualizado. ${PUBLISH_NOTE}`);
    } catch (error) { toast.error(errorMessage(error)); }
  }

  async function toggle(section: Section) {
    try {
      await visibility.mutateAsync({ key: section.key, isVisible: !section.isVisible });
      toast.success(`${section.label}: ${section.isVisible ? 'oculta' : 'visible'}. ${PUBLISH_NOTE}`);
    } catch (error) { toast.error(errorMessage(error)); }
  }

  const row = (section: Section, index?: number) => (
    <li key={section.key} className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center ${section.isVisible ? '' : 'bg-fondo/70'}`}>
      {index !== undefined && (
        <div className="flex gap-1 sm:flex-col">
          <button type="button" disabled={index === 0 || reorder.isPending} onClick={() => move(index, -1)} aria-label={`Subir ${section.label}`} className="panel-btn panel-btn-ghost size-7 px-0"><ArrowUp className="size-4" /></button>
          <button type="button" disabled={index === page.length - 1 || reorder.isPending} onClick={() => move(index, 1)} aria-label={`Bajar ${section.label}`} className="panel-btn panel-btn-ghost size-7 px-0"><ArrowDown className="size-4" /></button>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          {section.label}
          {!section.isVisible && <Badge tone="neutro">Oculta</Badge>}
          {section.kind === 'meta' && <Badge tone="info">Google y redes</Badge>}
          {section.kind === 'widget' && <Badge tone="info">Chat</Badge>}
        </p>
        <p className="text-xs text-acero-oscuro">{section.description}{section.updatedAt ? ` · editada ${timeAgo(section.updatedAt)}` : ''}</p>
      </div>
      <div className="flex gap-2">
        {section.kind !== 'meta' && (
          <Button size="sm" variant="ghost" onClick={() => toggle(section)} loading={visibility.isPending && visibility.variables?.key === section.key}>
            {section.isVisible ? <><EyeOff className="size-4" />Ocultar</> : <><Eye className="size-4" />Mostrar</>}
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => setEditing(section)}><Pencil className="size-4" />Editar</Button>
      </div>
    </li>
  );

  return (
    <div className="space-y-5">
      <section className="panel-card overflow-hidden">
        <div className="border-b border-celeste px-5 py-4">
          <h2 className="font-display text-lg font-bold">Página principal</h2>
          <p className="text-xs text-acero-oscuro">En el mismo orden en que aparecen en la web.</p>
        </div>
        <ul className="divide-y divide-celeste">{page.map((s, i) => row(s, i))}</ul>
      </section>
      <section className="panel-card overflow-hidden">
        <div className="border-b border-celeste px-5 py-4"><h2 className="font-display text-lg font-bold">Asistente y buscadores</h2></div>
        <ul className="divide-y divide-celeste">{others.map((s) => row(s))}</ul>
      </section>
      {editing && <SectionEditor key={editing.key} section={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function SectionEditor({ section, onClose }: { section: Section; onClose: () => void }) {
  const client = useQueryClient();
  const toast = useToast();
  const [value, setValue] = useState<Record<string, unknown>>(section.content ?? {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const save = useMutation({
    mutationFn: (content: Record<string, unknown>) => api.put<Section>(`admin/cms/sections/${section.key}`, { content }),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });

  async function submit() {
    try {
      await save.mutateAsync(cleanForApi(section.fields, value));
      toast.success(`${section.label} guardada. ${PUBLISH_NOTE}`);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) {
        // Rutas de error de la API: "title", "stats.0.value" (a veces con el prefijo "content.").
        setErrors(Object.fromEntries(Object.entries(error.fieldErrors).map(([k, v]) => [k.replace(/^content\./, ''), v])));
        toast.error('Revisa los campos marcados.');
      } else toast.error(errorMessage(error));
    }
  }

  const close = () => {
    if (dirty && !window.confirm('Tienes cambios sin guardar. ¿Salir sin guardar?')) return;
    onClose();
  };

  return (
    <Dialog
      open onClose={close} variant="side" title={section.label} description={section.description}
      footer={<><Button variant="outline" onClick={close} disabled={save.isPending}>Cancelar</Button><Button onClick={submit} loading={save.isPending}>Guardar y publicar</Button></>}
    >
      {section.dataSource && (
        <p className="mb-5 rounded-xl border border-celeste bg-celeste/25 px-4 py-3 text-sm">Esta sección también muestra registros que se editan en su propia pestaña de este panel.</p>
      )}
      <SectionFields fields={section.fields} value={value} errors={errors} onChange={(v) => { setValue(v); setDirty(true); }} />
    </Dialog>
  );
}
