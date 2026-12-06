import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import { siteUrl } from '@/lib/format';
import './globals.css';

// Fuentes servidas desde el propio dominio (sin pedidos a Google en el navegador).
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' });
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'Academia Newton', template: '%s | Academia Newton' },
  icons: { icon: '/logo.png' },
};

export const viewport: Viewport = { themeColor: '#052659' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE" data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
