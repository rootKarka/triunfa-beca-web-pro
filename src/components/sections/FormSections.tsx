// Secciones de formularios: textos del CMS + formularios interactivos (componentes cliente).
import { Mail, MessageCircle, Phone } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { InfoForm as InfoFormFields } from '@/components/forms/InfoForm';
import { EnrollmentForm } from '@/components/forms/EnrollmentForm';
import { telLink, whatsappLink } from '@/lib/format';

export function InfoForm({ content, data, tone }: SectionProps) {
  const { settings } = data;
  const contacts = [
    settings.phone && { icon: Phone, title: 'Informes', text: settings.phone, href: telLink(settings.phone) },
    settings.email && { icon: Mail, title: 'Correo', text: settings.email, href: `mailto:${settings.email}` },
    settings.whatsapp && {
      icon: MessageCircle, title: 'Respuesta rápida', text: 'Te escribimos por WhatsApp', href: whatsappLink(settings),
    },
  ].filter(Boolean) as { icon: typeof Phone; title: string; text: string; href: string | null }[];

  return (
    <Section id="informes" tone={tone}>
      <div className="grid items-start gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.description} align="left" />
          <ul className="space-y-3">
            {contacts.map(({ icon: ContactIcon, title, text, href }) => (
              <li key={title}>
                <a
                  href={href ?? undefined}
                  {...(href?.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="flex items-center gap-4 rounded-2xl border border-marino/10 bg-white px-5 py-4 hover:shadow-[0_12px_30px_-20px_rgba(5,38,89,0.5)]"
                >
                  <span className="grid size-11 place-items-center rounded-full bg-celeste text-marino">
                    <ContactIcon className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-noche">{title}</span>
                    <span className="block text-sm text-acero-oscuro">{text}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <InfoFormFields levels={data.levels} services={data.services} submitLabel={content.submitLabel} />
      </div>
    </Section>
  );
}

export function Enrollment({ content, data, tone }: SectionProps) {
  return (
    <Section id="matricula" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.description} />
      <EnrollmentForm
        levels={data.levels}
        services={data.services}
        shifts={data.shifts}
        submitLabel={content.submitLabel}
      />
    </Section>
  );
}
