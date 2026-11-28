// Preguntas frecuentes con <details>: acordeón accesible y sin JavaScript.
import { ChevronDown } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';

export function Faq({ content, data, tone }: SectionProps) {
  if (data.faqs.length === 0) return null;

  return (
    <Section id="preguntas-frecuentes" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <div className="mx-auto max-w-3xl space-y-3">
        {data.faqs.map((faq) => (
          <details key={faq.id} className="group rounded-2xl border border-marino/10 bg-white px-6 py-1 shadow-[0_8px_30px_-24px_rgba(5,38,89,0.5)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-base font-bold text-noche marker:hidden md:text-lg">
              {faq.question}
              <ChevronDown className="size-5 shrink-0 text-acero transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="pb-5 text-sm leading-relaxed text-acero-oscuro md:text-base">{faq.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
