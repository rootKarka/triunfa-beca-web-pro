// Contacto: tarjetas con dirección, WhatsApp y correo + mapa (o enlace a Google Maps).
import type { ReactNode } from 'react';
import { Mail, MapPin, Navigation } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { Section, SectionHeader } from '@/components/ui/Section';
import { WhatsAppIcon } from '@/components/site/WhatsAppIcon';
import { mapsSearchLink, whatsappLink } from '@/lib/format';

export function Contact({ content, data, tone }: SectionProps) {
  const { settings } = data;
  const maps = mapsSearchLink(settings);
  const whatsapp = whatsappLink(settings);

  const cards = [
    settings.address && {
      icon: <MapPin className="size-5" aria-hidden="true" />,
      color: 'bg-rojo',
      title: 'Dirección',
      lines: [settings.address, settings.addressReference, settings.city].filter(Boolean) as string[],
      href: maps,
    },
    settings.phone && {
      icon: <WhatsAppIcon className="size-5" />,
      color: 'bg-[#25D366]',
      title: 'WhatsApp',
      lines: [settings.phone],
      href: whatsapp,
    },
    settings.email && {
      icon: <Mail className="size-5" aria-hidden="true" />,
      color: 'bg-marino',
      title: 'Correo',
      lines: [settings.email],
      href: `mailto:${settings.email}`,
    },
  ].filter(Boolean) as { icon: ReactNode; color: string; title: string; lines: string[]; href: string | null }[];

  return (
    <Section id="contacto" tone={tone}>
      <SectionHeader eyebrow={content.eyebrow} title={content.title} subtitle={content.subtitle} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <ul className="space-y-4">
          {cards.map((card) => (
            <li key={card.title}>
              <a
                href={card.href ?? undefined}
                target={card.href?.startsWith('https://') ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="flex gap-4 rounded-3xl border border-marino/10 bg-white p-6 transition-shadow hover:shadow-[0_16px_40px_-24px_rgba(5,38,89,0.45)]"
              >
                <span className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${card.color}`}>{card.icon}</span>
                <span>
                  <span className="block font-display text-lg font-bold text-noche">{card.title}</span>
                  {card.lines.map((line) => (
                    <span key={line} className="block text-sm text-acero-oscuro">{line}</span>
                  ))}
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="min-h-80 overflow-hidden rounded-3xl bg-marino">
          {content.mapEmbedUrl ? (
            <iframe
              src={content.mapEmbedUrl}
              title="Ubicación de Triunfa Beca en Google Maps"
              className="size-full min-h-80 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="flex size-full min-h-80 flex-col items-center justify-center gap-4 p-8 text-center text-white">
              <span className="grid size-16 place-items-center rounded-full bg-rojo">
                <Navigation className="size-7" aria-hidden="true" />
              </span>
              <p className="font-display text-2xl font-bold">Academia Triunfa Beca</p>
              <p className="text-celeste">
                {[settings.address, settings.addressReference].filter(Boolean).join(' · ')}
              </p>
              {maps && (
                <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full bg-dorado px-5 py-2.5 text-sm font-bold text-noche">
                  Cómo llegar
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
