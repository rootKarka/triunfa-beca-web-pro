'use client';
// Lista + formulario genérico para las tablas del contenido (crear, editar, ordenar, publicar y eliminar).
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/panel/client';
import { thumb } from '@/lib/panel/media';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog, Dialog } from '../ui/Dialog';
import { TextArea, TextInput } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';
import { IconPicker } from './IconPicker';
import { ImageInput } from './ImageInput';
import { ENTITY_CONFIGS, slugify, type EntityConfig } from './entities';

type Row = Record<string, unknown> & { id: string; sortOrder: number };
const ICON_OPTIONS = [
  'blocks', 'pencil-ruler', 'library', 'graduation-cap', 'school', 'book-open-check', 'calculator', 'brain', 'lightbulb',
  'target', 'trophy', 'star', 'award', 'puzzle', 'palette', 'music', 'users', 'sparkles',
];

export function EntityManager({ entity, levelId, compact = false }: { entity: EntityConfig['entity']; levelId?: string; compact?: boolean }) {
  const config = ENTITY_CONFIGS[entity];
  const client = useQueryClient();
  const toast = useToast();
  const key = ['cms', entity, levelId ?? null];
  const list = useQuery({ queryKey: key, queryFn: () => api.get<Row[]>(`admin/cms/${entity}`, { levelId }) });
  const [editing, setEditing] = useState<Row | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const invalidate = () => {
    client.invalidateQueries({ queryKey: ['cms', entity] });
    if (entity === 'grades') client.invalidateQueries({ queryKey: ['cms', 'levels'] }); // los niveles muestran sus grados
  };
  const patch = useMutation({ mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api.patch<Row>(`admin/cms/${entity}/${id}`, body), onSuccess: invalidate });
  const reorder = useMutation({ mutationFn: (ids: string[]) => api.put<Row[]>(`admin/cms/${entity}/order`, { ids }), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id: string) => api.del(`admin/cms/${entity}/${id}`), onSuccess: invalidate });

  // Los grados se piden por nivel; la API devuelve todos los grados si no se filtra.
  const rows = (list.data ?? []).filter((r) => !levelId || r.levelId === levelId);

  async function move(index: number, delta: number) {
    const ids = rows.map((r) => r.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    try { await reorder.mutateAsync(ids); } catch (error) { toast.error(errorMessage(error)); }
  }

  async function toggle(row: Row) {
    try {
      await patch.mutateAsync({ id: row.id, body: { [config.toggle]: !row[config.toggle] } });
      toast.success(row[config.toggle] ? `${config.title_of(row)}: oculto en la web` : `${config.title_of(row)}: visible en la web`);
    } catch (error) { toast.error(errorMessage(error)); }
  }

  async function onDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success('Eliminado');
    } catch (error) {
      toast.error(error instanceof ApiError && error.code === 'IN_USE' ? `No se puede eliminar: tiene matrículas o registros asociados. Ocúltalo en su lugar.` : errorMessage(error));
    }
    setDeleting(null);
  }

  const visibleLabel = config.toggle === 'isPublished' ? ['Publicado', 'Oculto'] : ['Activo', 'Inactivo'];

  return (
    <section className={compact ? '' : 'panel-card overflow-hidden'}>
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${compact ? 'mb-3' : 'border-b border-celeste px-5 py-4'}`}>
        <div>
          <h2 className="font-display text-lg font-bold">{config.title}</h2>
          {!compact && <p className="text-xs text-acero-oscuro">{config.description}</p>}
        </div>
        <Button size="sm" onClick={() => setEditing('new')}><Plus className="size-4" />Agregar {config.singular}</Button>
      </div>

      {list.data ? (
        rows.length ? (
          <ul className={`divide-y divide-celeste ${compact ? 'rounded-xl border border-celeste' : ''}`}>
            {rows.map((row, i) => {
              const image = config.image_of?.(row);
              const visible = Boolean(row[config.toggle]);
              return (
                <li key={row.id} className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center ${visible ? '' : 'bg-fondo/70'}`}>
                  {config.sortable && entity !== 'admittedStudents' && (
                    <div className="flex gap-1 sm:flex-col">
                      <button type="button" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)} aria-label={`Subir ${config.title_of(row)}`} className="panel-btn panel-btn-ghost size-7 px-0"><ArrowUp className="size-4" /></button>
                      <button type="button" disabled={i === rows.length - 1 || reorder.isPending} onClick={() => move(i, 1)} aria-label={`Bajar ${config.title_of(row)}`} className="panel-btn panel-btn-ghost size-7 px-0"><ArrowDown className="size-4" /></button>
                    </div>
                  )}
                  {config.image_of && (
                    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-fondo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {image ? <img src={thumb(image, 160)} alt="" className="size-full object-cover" /> : <ImageOff aria-hidden="true" className="size-5 text-gris-azul" />}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-bold">{config.title_of(row)}{!visible && <Badge tone="neutro">{visibleLabel[1]}</Badge>}</p>
                    {config.subtitle_of && <p className="truncate text-xs text-acero-oscuro">{config.subtitle_of(row)}</p>}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <label className="mr-1 inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-acero-oscuro">
                      <input type="checkbox" checked={visible} onChange={() => toggle(row)} className="size-4 accent-marino" />
                      {visibleLabel[0]}
                    </label>
                    <Button size="sm" variant="outline" onClick={() => setEditing(row)}><Pencil className="size-4" />Editar</Button>
                    <button type="button" onClick={() => setDeleting(row)} aria-label={`Eliminar ${config.title_of(row)}`} className="panel-btn panel-btn-ghost size-9 px-0 text-alerta"><Trash2 className="size-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <EmptyState title={`Aún no hay ${config.title.toLowerCase()}`} />
      ) : list.isPending ? <LoadingRows rows={3} /> : <ErrorState error={list.error} onRetry={() => list.refetch()} />}

      {editing && (
        <EntityForm
          key={editing === 'new' ? 'new' : editing.id} config={config} row={editing === 'new' ? null : editing} levelId={levelId}
          nextSortOrder={rows.reduce((m, r) => Math.max(m, r.sortOrder ?? 0), -1) + 1}
          onClose={() => setEditing(null)} onSaved={() => { invalidate(); setEditing(null); }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={onDelete} loading={remove.isPending} danger confirmLabel="Eliminar"
        title={`¿Eliminar ${config.singular}?`}
        message={deleting ? <>Se eliminará <strong>{config.title_of(deleting)}</strong> de la web. Si solo quieres esconderlo, desmarca “{visibleLabel[0]}”.</> : ''}
      />
    </section>
  );
}

function EntityForm({ config, row, levelId, nextSortOrder, onClose, onSaved }: {
  config: EntityConfig; row: Row | null; levelId?: string; nextSortOrder: number; onClose: () => void; onSaved: () => void;
}) {
  const toast = useToast();
  const initial = Object.fromEntries(config.fields.map((f) => [f.name, row?.[f.name] ?? (f.type === 'icon' ? ICON_OPTIONS[0] : f.type === 'image' ? null : '')]));
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(Boolean(row));
  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) => (row ? api.patch(`admin/cms/${config.entity}/${row.id}`, body) : api.post(`admin/cms/${config.entity}`, body)),
  });

  const set = (name: string, value: unknown) => {
    setValues((v) => {
      const next = { ...v, [name]: value };
      // El identificador se arma solo desde el nombre al crear (se puede cambiar a mano).
      for (const f of config.fields) if (f.type === 'slug' && f.from === name && !slugTouched) next[f.name] = slugify(String(value));
      return next;
    });
    setErrors((e) => ({ ...e, [name]: '' }));
  };

  function validate() {
    const found: Record<string, string> = {};
    for (const f of config.fields) {
      const v = values[f.name];
      if (f.type === 'text' || f.type === 'textarea') {
        const s = String(v ?? '').trim();
        if (f.required && s.length < (f.min ?? 1)) found[f.name] = f.min && f.min > 1 ? `Mínimo ${f.min} caracteres` : 'Obligatorio';
        else if (s.length > f.max) found[f.name] = `Máximo ${f.max} caracteres`;
      } else if (f.type === 'number') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < f.min || n > f.max) found[f.name] = `Entre ${f.min} y ${f.max}`;
      } else if (f.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v ?? ''))) found[f.name] = 'Hora inválida';
      else if (f.type === 'slug' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(v ?? ''))) found[f.name] = 'Solo minúsculas, números y guiones';
    }
    const start = values.startTime as string | undefined;
    const end = values.endTime as string | undefined;
    if (start && end && start >= end) found.endTime = 'Debe ser posterior a la hora de inicio';
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    const body: Record<string, unknown> = {};
    for (const f of config.fields) {
      let v = values[f.name];
      if (f.type === 'number') v = Number(v);
      if (typeof v === 'string') v = v.trim();
      // Campos opcionales vacíos: null = "borrar el dato".
      if ((f.type === 'image' || ('nullable' in f && f.nullable)) && (v === '' || v === undefined)) v = null;
      if (f.type === 'image' && v && typeof v === 'object') v = (v as { url: string }).url;
      body[f.name] = v;
    }
    if (!row) {
      body.sortOrder = nextSortOrder;
      if (config.entity === 'grades') body.levelId = levelId;
    }
    try {
      await save.mutateAsync(body);
      toast.success(`${row ? 'Cambios guardados' : 'Agregado'}. Se publica en la web en unos segundos.`);
      onSaved();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      else toast.error(error instanceof ApiError && error.code === 'CONFLICT' ? 'Ya existe uno con ese identificador. Cámbialo.' : errorMessage(error));
    }
  }

  return (
    <Dialog open onClose={onClose} variant="side" title={row ? `Editar ${config.singular}` : `Agregar ${config.singular}`}
      footer={<><Button variant="outline" onClick={onClose} disabled={save.isPending}>Cancelar</Button><Button type="submit" form="entity-form" loading={save.isPending}>Guardar</Button></>}>
      <form id="entity-form" onSubmit={submit} noValidate className="space-y-5">
        {config.fields.map((f) => {
          const v = values[f.name];
          switch (f.type) {
            case 'text':
              return <TextInput key={f.name} label={f.label} value={String(v ?? '')} maxLength={f.max + 20} placeholder={f.placeholder} hint={f.hint} error={errors[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
            case 'textarea':
              return <TextArea key={f.name} label={f.label} value={String(v ?? '')} rows={f.max > 400 ? 6 : 3} hint={f.hint ?? `Máximo ${f.max} caracteres.`} error={errors[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
            case 'number':
              return <TextInput key={f.name} label={f.label} type="number" inputMode="numeric" min={f.min} max={f.max} value={String(v ?? '')} error={errors[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
            case 'time':
              return <TextInput key={f.name} label={f.label} type="time" value={String(v ?? '')} error={errors[f.name]} onChange={(e) => set(f.name, e.target.value)} />;
            case 'slug':
              return <TextInput key={f.name} label={f.label} value={String(v ?? '')} hint="Se usa internamente y en los enlaces. Se genera solo desde el nombre." error={errors[f.name]} onChange={(e) => { setSlugTouched(true); set(f.name, e.target.value.toLowerCase()); }} />;
            case 'icon':
              return <IconPicker key={f.name} label={f.label} value={String(v ?? '')} options={ICON_OPTIONS} error={errors[f.name]} onChange={(x) => set(f.name, x)} />;
            case 'image': {
              const url = typeof v === 'string' ? v : (v as { url?: string } | null)?.url;
              return <ImageInput key={f.name} label={f.label} folder={f.folder} value={url ? { url } : null} error={errors[f.name]} onChange={(x) => set(f.name, x?.url ?? null)} />;
            }
            default:
              return null;
          }
        })}
      </form>
    </Dialog>
  );
}
