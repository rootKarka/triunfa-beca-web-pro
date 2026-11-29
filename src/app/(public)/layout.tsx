// Estructura común de la web pública: barra superior, contenido, pie y botón de WhatsApp.
import type { ReactNode } from 'react';
import { getContent } from '@/lib/content';
import { buildNav, hasSection } from '@/lib/navigation';
import { whatsappLink } from '@/lib/format';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
import { ChatWidget } from '@/components/chat/ChatWidget';
import { LiveContent } from '@/components/site/LiveContent';
import { contentVersion } from '@/lib/content-version';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const data = await getContent();
  const links = buildNav(data.sections);
  const ctaHref = hasSection(data.sections, 'matricula') ? '/#matricula' : null;

  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-dorado focus:px-4 focus:py-2 focus:font-bold"
      >
        Saltar al contenido
      </a>
      <Header links={links} ctaHref={ctaHref} />
      <main id="contenido">{children}</main>
      <Footer settings={data.settings} links={links} />
      <WhatsAppButton href={whatsappLink(data.settings)} raised={Boolean(data.assistant)} />
      <LiveContent version={contentVersion(data)} />
      {data.assistant && <ChatWidget assistant={data.assistant} whatsappHref={whatsappLink(data.settings)} />}
    </>
  );
}
