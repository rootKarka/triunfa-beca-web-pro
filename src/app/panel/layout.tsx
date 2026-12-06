// Todo /panel: privado (fuera de buscadores) y con su propio fondo.
import type { ReactNode } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Panel', template: '%s | Panel Academia Newton' },
  robots: { index: false, follow: false },
};

export default function PanelRootLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-fondo text-noche">{children}</div>;
}
