// Portada: mensaje principal a la izquierda; collage de fotos reales y tarjeta de ingresantes a la derecha.
import { GraduationCap, ImageIcon } from 'lucide-react';
import type { SectionProps } from '@/lib/types';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CloudImage } from '@/components/ui/CloudImage';

type HeroImage = { image: { url: string; alt?: string } };

function PhotoSlot({ item, className, priority, sizes, ratio }: {
  item?: HeroImage; className: string; priority?: boolean; sizes: string; ratio: number;
}) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-white/10 ring-4 ring-white/15 ${className}`}>
      {item ? (
        <CloudImage
          src={item.image.url}
          alt={item.image.alt ?? ''}
          sizes={sizes}
          ratio={ratio}
          priority={priority}
          className="size-full object-cover"
        />
      ) : (
        <div className="grid size-full place-items-center text-white/40">
          <ImageIcon className="size-10" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function Hero({ content, data }: SectionProps) {
  const images = (content.images ?? []) as HeroImage[];
  const latest = data.admittedStudents.slice(0, 3);

  return (
    <section id="inicio" className="relative overflow-hidden bg-marino pt-32 pb-20 text-white md:pt-40 md:pb-28">
      {/* Fondo: brillo suave y cuadrícula tenue, sin imágenes pesadas */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -right-32 size-[34rem] rounded-full bg-acero/30 blur-3xl" />
        <div className="absolute -bottom-48 -left-40 size-[28rem] rounded-full bg-noche/60 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(193,232,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(193,232,255,0.06)_1px,transparent_1px)] bg-[size:56px_56px]" />
      </div>

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 md:px-8 lg:grid-cols-[1.05fr_1fr]">
        <div>
          {content.badge && (
            <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-celeste px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-noche">
              <GraduationCap className="size-4" aria-hidden="true" />
              {content.badge}
            </p>
          )}
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {content.title}
          </h1>
          <p className="mt-6 text-lg font-semibold text-dorado md:text-xl">{content.subtitle}</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-celeste/90 md:text-lg">{content.description}</p>

          <div className="mt-9 flex flex-wrap gap-3">
            {content.primaryButton && <ButtonLink href={content.primaryButton.href}>{content.primaryButton.label}</ButtonLink>}
            {content.secondaryButton && (
              <ButtonLink href={content.secondaryButton.href} variant="outline-light">
                {content.secondaryButton.label}
              </ButtonLink>
            )}
          </div>

          {content.stats?.length > 0 && (
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-3">
              {content.stats.map((stat: { value: string; label: string }) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-3xl font-extrabold text-dorado">{stat.value}</dd>
                  <dd className="mt-1 text-xs font-semibold leading-snug text-celeste">{stat.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Collage: una foto grande y dos pequeñas */}
        <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
          <div className="grid grid-cols-5 grid-rows-6 gap-4" style={{ aspectRatio: '1 / 1' }}>
            <PhotoSlot item={images[0]} priority ratio={3 / 4} sizes="(min-width: 1024px) 30vw, 60vw" className="col-span-3 row-span-6" />
            <PhotoSlot item={images[1]} ratio={1} sizes="(min-width: 1024px) 20vw, 40vw" className="col-span-2 row-span-3" />
            <PhotoSlot item={images[2]} ratio={1} sizes="(min-width: 1024px) 20vw, 40vw" className="col-span-2 row-span-3" />
          </div>

          {latest.length > 0 && (
            <div className="absolute -bottom-8 left-4 right-4 rounded-2xl bg-white p-4 text-noche shadow-2xl shadow-noche/40 sm:left-auto sm:right-6 sm:w-72">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-acero-oscuro">Nuestros ingresantes</p>
              <ul className="space-y-1.5">
                {latest.map((student) => (
                  <li key={student.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">{student.career}</span>
                    <span className="shrink-0 rounded-full bg-celeste px-2 py-0.5 text-xs font-bold text-marino">
                      {student.university}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
