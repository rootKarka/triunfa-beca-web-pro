// Pie de página: datos de contacto y enlaces. Todo sale de los ajustes del CMS.
import Image from 'next/image';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { NavLink } from '@/lib/navigation';
import type { Settings } from '@/lib/types';
import { mapsSearchLink, telLink } from '@/lib/format';

export function Footer({ settings, links }: { settings: Settings; links: NavLink[] }) {
  const year = new Date().getFullYear();
  const maps = mapsSearchLink(settings);
  const social = [
    ['Facebook', settings.facebookUrl],
    ['Instagram', settings.instagramUrl],
    ['TikTok', settings.tiktokUrl],
  ].filter(([, url]) => url) as [string, string][];

  return (
    <footer className="bg-noche text-celeste">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-3 md:px-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full bg-white">
              <Image src="/logo.png" alt="" width={40} height={40} />
            </span>
            <span className="font-display text-xl font-bold text-white">Academia Newton</span>
          </div>
          {settings.slogan && <p className="mt-4 max-w-xs text-sm leading-relaxed">{settings.slogan}</p>}
          {social.length > 0 && (
            <ul className="mt-5 flex gap-4 text-sm font-semibold">
              {social.map(([label, url]) => (
                <li key={label}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-white hover:text-dorado">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Secciones">
          <h2 className="mb-4 font-display text-base font-bold text-dorado">Navegación</h2>
          <ul className="grid grid-cols-2 gap-y-2.5 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-white">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-4 font-display text-base font-bold text-dorado">Contacto</h2>
          <ul className="space-y-3 text-sm">
            {settings.phone && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gris-azul" aria-hidden="true" />
                <a href={telLink(settings.phone) ?? undefined} className="hover:text-white">{settings.phone}</a>
              </li>
            )}
            {settings.email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-gris-azul" aria-hidden="true" />
                <a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a>
              </li>
            )}
            {settings.address && (
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gris-azul" aria-hidden="true" />
                <a href={maps ?? undefined} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  {settings.address}
                  {settings.addressReference && <span className="block text-gris-azul">{settings.addressReference}</span>}
                  {settings.city && <span className="block text-gris-azul">{settings.city}</span>}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-gris-azul sm:flex-row md:px-8">
          <p>© {year} Academia Newton. Todos los derechos reservados.</p>
          <a href="/privacidad" className="hover:text-white">
            Política de privacidad
          </a>
        </div>
      </div>
    </footer>
  );
}
