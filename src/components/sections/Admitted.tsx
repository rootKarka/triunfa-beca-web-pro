// Ingresantes: la prueba social más fuerte de la academia.
// En celular es un carrusel con desplazamiento táctil (solo CSS, sin JavaScript).
import { Quote } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { CloudImage } from '@/components/ui/CloudImage';
import { initials } from '@/lib/format';

export function Admitted({ content, data, tone }: SectionProps) {
  if (data.admittedStudents.length === 0) return null;

  return (
    <Section id="ingresantes" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <ul className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
        {data.admittedStudents.map((student) => (
          <li
            key={student.id}
            className="w-[78%] shrink-0 snap-start overflow-hidden rounded-3xl border border-marino/10 bg-white shadow-[0_12px_40px_-20px_rgba(5,38,89,0.35)] sm:w-[46%] md:w-auto"
          >
            <div className="relative aspect-[4/5] bg-celeste">
              {student.photoUrl ? (
                <CloudImage
                  src={student.photoUrl}
                  alt={`${student.fullName}, ingresante a ${student.career}`}
                  ratio={4 / 5}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 80vw"
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center font-display text-5xl font-bold text-marino/40">
                  {initials(student.fullName)}
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-full bg-dorado px-3 py-1 text-xs font-bold text-noche">
                Ingresó {student.year}
              </span>
            </div>
            <div className="p-5">
              <p className="font-display text-lg font-bold leading-tight text-noche">{student.career}</p>
              <p className="mt-1 text-sm font-semibold text-marino">{student.university}</p>
              <p className="mt-3 text-sm text-acero-oscuro">{student.fullName}</p>
              {student.quote && (
                <blockquote className="mt-4 flex gap-2 border-t border-marino/10 pt-4 text-sm leading-relaxed text-noche/80">
                  <Quote className="size-4 shrink-0 text-acero" aria-hidden="true" />
                  <span>{student.quote}</span>
                </blockquote>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
