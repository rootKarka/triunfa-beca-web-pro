'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/panel/client';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import { PageHeader } from '../ui/States';
import { EntityManager } from './EntityManager';
import { SectionsManager } from './SectionsManager';
import { SettingsForm } from './SettingsForm';

const TABS = [
  { value: 'secciones', label: 'Secciones' },
  { value: 'ingresantes', label: 'Ingresantes' },
  { value: 'talleres', label: 'Talleres' },
  { value: 'preguntas', label: 'Preguntas frecuentes' },
  { value: 'niveles', label: 'Niveles y opciones' },
  { value: 'contacto', label: 'Datos de contacto' },
] as const;

export function ContentPage() {
  const { values, set } = useUrlFilters(['tab'] as const);
  const tab = TABS.some((t) => t.value === values.tab) ? values.tab : 'secciones';

  return (
    <div>
      <PageHeader
        title="Contenido web"
        description="Todo lo que se ve en la página pública: textos, fotos, opciones de los formularios y datos de contacto."
        actions={<Link href="/" target="_blank" className="panel-btn panel-btn-outline h-11"><ExternalLink className="size-4" />Ver la web</Link>}
      />
      <div role="tablist" aria-label="Secciones del contenido" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-celeste bg-white p-1.5">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} onClick={() => set({ tab: t.value === 'secciones' ? null : t.value })}
            className={`panel-btn h-9 shrink-0 px-3.5 ${tab === t.value ? 'bg-marino text-white' : 'text-acero-oscuro hover:bg-fondo'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'secciones' && <SectionsManager />}
        {tab === 'ingresantes' && <EntityManager entity="admittedStudents" />}
        {tab === 'talleres' && <EntityManager entity="workshops" />}
        {tab === 'preguntas' && <EntityManager entity="faqs" />}
        {tab === 'niveles' && <LevelsAndOptions />}
        {tab === 'contacto' && <SettingsForm />}
      </div>
    </div>
  );
}

function LevelsAndOptions() {
  const levels = useQuery({ queryKey: ['cms', 'levels', null], queryFn: () => api.get<{ id: string; name: string }[]>('admin/cms/levels') });
  const [levelId, setLevelId] = useState('');
  const selected = levelId || levels.data?.[0]?.id || '';

  return (
    <div className="space-y-5">
      <EntityManager entity="levels" />
      <section className="panel-card p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Grados por nivel</h2>
            <p className="text-xs text-acero-oscuro">Se eligen en el formulario de matrícula.</p>
          </div>
          <label>
            <span className="sr-only">Nivel</span>
            <select className="panel-input h-10 min-w-48" value={selected} onChange={(e) => setLevelId(e.target.value)}>
              {(levels.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        </div>
        {selected && <EntityManager key={selected} entity="grades" levelId={selected} compact />}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <EntityManager entity="services" />
        <EntityManager entity="shifts" />
      </div>
    </div>
  );
}
