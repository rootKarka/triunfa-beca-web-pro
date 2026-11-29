// Niveles académicos. El botón de cada nivel baja al formulario de informes con ese nivel ya elegido.
import { ArrowRight } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Icon } from '@/components/ui/Icon';
import { LevelLink } from '@/components/forms/LevelLink';

// Un acento por nivel para diferenciarlos, siempre dentro de la paleta.
const ACCENTS = ['bg-dorado text-noche', 'bg-acero text-white', 'bg-marino text-white', 'bg-noche text-dorado'];

export function Levels({ content, data, tone }: SectionProps) {
  if (data.levels.length === 0) return null;

  return (
    <Section id="niveles" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {data.levels.map((level, index) => (
          <li
            key={level.id}
            className="group flex flex-col rounded-3xl border border-marino/10 bg-white p-7 transition-shadow hover:shadow-[0_20px_50px_-24px_rgba(5,38,89,0.45)]"
          >
            <span className={`grid size-14 place-items-center rounded-2xl ${ACCENTS[index % ACCENTS.length]}`}>
              <Icon name={level.icon} className="size-7" />
            </span>
            <h3 className="mt-5 font-display text-xl font-bold text-noche xl:text-2xl">{level.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-acero-oscuro">{level.description}</p>
            {level.grades.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`Grados de ${level.name}`}>
                {level.grades.map((grade) => (
                  <li key={grade.id} className="rounded-full bg-fondo px-2.5 py-1 text-xs font-semibold text-marino">
                    {grade.name}
                  </li>
                ))}
              </ul>
            )}
            <LevelLink slug={level.slug} className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-marino">
              {content.cardButtonLabel}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </LevelLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
