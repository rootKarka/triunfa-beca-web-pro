// Talleres de sábado: tarjetas con foto (o ícono si aún no hay foto).
import { CalendarDays, Shapes } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { CloudImage } from '@/components/ui/CloudImage';

export function Workshops({ content, data, tone }: SectionProps) {
  if (data.workshops.length === 0) return null;

  return (
    <Section id="talleres" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.workshops.map((workshop) => (
          <li key={workshop.id} className="overflow-hidden rounded-3xl bg-white shadow-[0_12px_40px_-24px_rgba(5,38,89,0.4)]">
            <div className="aspect-[4/3] bg-celeste">
              {workshop.imageUrl ? (
                <CloudImage
                  src={workshop.imageUrl}
                  alt={`Taller de ${workshop.name}`}
                  ratio={4 / 3}
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center text-marino/40">
                  <Shapes className="size-14" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="p-6">
              <h3 className="font-display text-xl font-bold text-noche">{workshop.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-acero-oscuro">{workshop.description}</p>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-fondo px-3 py-1 text-xs font-bold text-marino">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {workshop.schedule}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
