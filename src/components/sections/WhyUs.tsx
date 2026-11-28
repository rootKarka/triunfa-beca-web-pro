// ¿Por qué elegirnos?: tarjetas con ícono.
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { Icon } from '@/components/ui/Icon';

export function WhyUs({ content, tone }: SectionProps) {
  return (
    <Section id="por-que-elegirnos" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {content.cards?.map((card: { icon: string; title: string; text: string }) => (
          <li key={card.title} className="rounded-3xl bg-white p-7 shadow-[0_12px_40px_-24px_rgba(5,38,89,0.4)]">
            <span className="grid size-13 place-items-center rounded-2xl bg-marino text-white">
              <Icon name={card.icon} className="size-6" />
            </span>
            <h3 className="mt-5 font-display text-lg font-bold text-noche">{card.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-acero-oscuro">{card.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
