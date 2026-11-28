// Beca 18: banda oscura destacada. Es el gancho principal (asesoría gratuita).
import { CircleCheck } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CloudImage } from '@/components/ui/CloudImage';
import { Icon } from '@/components/ui/Icon';

export function Beca18({ content }: SectionProps) {
  return (
    <section id="beca18" className="relative scroll-mt-24 overflow-hidden bg-noche py-20 text-white md:py-28">
      <div aria-hidden="true" className="absolute -left-24 top-10 size-96 rounded-full bg-marino blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 md:px-8 lg:grid-cols-2">
        <div>
          {content.badge && (
            <p className="mb-5 inline-block rounded-full bg-dorado px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-noche">
              {content.badge}
            </p>
          )}
          <h2 className="font-display text-3xl font-extrabold leading-tight md:text-5xl">{content.title}</h2>
          <p className="mt-5 text-base leading-relaxed text-celeste md:text-lg">{content.description}</p>
          <ul className="mt-7 space-y-3">
            {content.bullets?.map((bullet: { text: string }) => (
              <li key={bullet.text} className="flex gap-3 text-sm font-semibold md:text-base">
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-dorado" aria-hidden="true" />
                {bullet.text}
              </li>
            ))}
          </ul>
          {content.button && (
            <ButtonLink href={content.button.href} className="mt-9">
              {content.button.label}
            </ButtonLink>
          )}
        </div>

        <div className="space-y-4">
          {content.image?.url && (
            <div className="overflow-hidden rounded-3xl ring-4 ring-white/10">
              <CloudImage
                src={content.image.url}
                alt={content.image.alt ?? ''}
                ratio={16 / 9}
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="aspect-video w-full object-cover"
              />
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {content.cards?.map((card: { icon: string; title: string; text: string }) => (
              <li key={card.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <Icon name={card.icon} className="size-6 text-dorado" />
                <h3 className="mt-3 font-display text-lg font-bold">{card.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-celeste">{card.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
