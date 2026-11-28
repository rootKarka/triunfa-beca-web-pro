// Botones como enlaces. "primary" = dorado (la acción principal de cada vista).
import type { ReactNode } from 'react';

type Variant = 'primary' | 'outline-light' | 'outline-dark';

const variants: Record<Variant, string> = {
  primary: 'bg-dorado text-noche hover:bg-dorado-oscuro shadow-[0_8px_24px_-8px_rgba(255,194,61,0.7)]',
  'outline-light': 'border border-white/40 text-white hover:bg-white/10',
  'outline-dark': 'border border-marino/25 text-marino hover:bg-celeste/40',
};

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  className = '',
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  const external = href.startsWith('https://');
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dorado md:text-base ${variants[variant]} ${className}`}
    >
      {children}
    </a>
  );
}
