// Horarios: una tarjeta por turno activo.
import { Info, Moon, Sun } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { formatTime, isMorning } from '@/lib/format';

export function Schedule({ content, data, tone }: SectionProps) {
  if (data.shifts.length === 0) return null;

  return (
    <Section id="horarios" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <ul className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
        {data.shifts.map((shift) => {
          const morning = isMorning(shift.startTime);
          const ShiftIcon = morning ? Sun : Moon;
          return (
            <li key={shift.id} className="overflow-hidden rounded-3xl border border-marino/10 bg-white">
              <div className={`flex items-center gap-3 px-6 py-4 ${morning ? 'bg-dorado text-noche' : 'bg-marino text-white'}`}>
                <ShiftIcon className="size-6" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold">{shift.name}</h3>
              </div>
              <div className="px-6 py-7 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-acero-oscuro">{shift.days}</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-noche sm:text-3xl">
                  <span className="whitespace-nowrap">{formatTime(shift.startTime)}</span> –{' '}
                  <span className="whitespace-nowrap">{formatTime(shift.endTime)}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {content.note && (
        <p className="mx-auto mt-6 flex max-w-4xl items-center justify-center gap-2 rounded-2xl bg-fondo px-5 py-4 text-center text-sm font-semibold text-marino">
          <Info className="size-4 shrink-0" aria-hidden="true" />
          {content.note}
        </p>
      )}
    </Section>
  );
}
