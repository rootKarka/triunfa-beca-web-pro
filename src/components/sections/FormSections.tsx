// Secciones de formularios. ⚠️ TEMPORAL: los formularios reales (validación, Server Actions,
// pre-matrícula en 3 pasos) llegan en la siguiente entrega. Por ahora se muestran los textos del CMS.
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';

function Placeholder({ label }: { label: string }) {
  return (
    <div className="mx-auto max-w-3xl rounded-3xl border-2 border-dashed border-marino/20 bg-white p-10 text-center text-sm font-semibold text-acero-oscuro">
      {label} (próxima entrega)
    </div>
  );
}

export function InfoForm({ content, tone }: SectionProps) {
  return (
    <Section id="informes" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.description} />
      <Placeholder label="Formulario de informes" />
    </Section>
  );
}

export function Enrollment({ content, tone }: SectionProps) {
  return (
    <Section id="matricula" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.description} />
      <Placeholder label="Formulario de pre-matrícula en 3 pasos" />
    </Section>
  );
}
