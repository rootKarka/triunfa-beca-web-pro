// Contenedor común de secciones: ancla (#id), fondo, ancho máximo y encabezado.
import type { ReactNode } from 'react';

type Tone = 'white' | 'soft' | 'dark';

const tones: Record<Tone, string> = {
  white: 'bg-white',
  soft: 'bg-fondo',
  dark: 'bg-marino text-white',
};

export function Section({
  id,
  tone = 'white',
  children,
  className = '',
}: {
  id: string;
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-24 py-20 md:py-28 ${tones[tone]} ${className}`}>
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">{children}</div>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  dark = false,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  align?: 'center' | 'left';
}) {
  const centered = align === 'center';
  return (
    <header className={`mb-12 max-w-2xl ${centered ? 'mx-auto text-center' : ''}`}>
      {eyebrow && (
        <p
          className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${
            dark ? 'bg-white/10 text-celeste' : 'bg-celeste/60 text-marino'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2 className={`font-display text-3xl font-bold leading-tight md:text-4xl ${dark ? 'text-white' : 'text-noche'}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-base leading-relaxed md:text-lg ${dark ? 'text-celeste' : 'text-acero-oscuro'}`}>
          {subtitle}
        </p>
      )}
    </header>
  );
}
