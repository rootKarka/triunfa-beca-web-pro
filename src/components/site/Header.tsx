'use client';

// Barra superior: transparente sobre la portada, sólida al hacer scroll. Menú desplegable en celular.
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { NavLink } from '@/lib/navigation';

export function Header({ links, ctaHref }: { links: NavLink[]; ctaHref: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const solid = scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? 'bg-white/95 shadow-[0_1px_0_rgba(2,16,36,0.08)] backdrop-blur' : 'bg-transparent'
      }`}
    >
      <nav aria-label="Principal" className="mx-auto flex h-18 max-w-6xl items-center justify-between px-5 md:px-8">
        <a href="/#inicio" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="grid size-11 place-items-center rounded-full bg-white shadow-sm">
            <Image src="/logo.png" alt="" width={36} height={36} priority />
          </span>
          <span className={`font-display text-lg font-bold tracking-tight ${solid ? 'text-marino' : 'text-white'}`}>
            Academia Newton
          </span>
        </a>

        <ul className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className={`text-sm font-semibold transition-colors ${
                  solid ? 'text-noche/80 hover:text-marino' : 'text-white/85 hover:text-white'
                }`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          {ctaHref && (
            <a
              href={ctaHref}
              className="hidden rounded-full bg-dorado px-5 py-2.5 text-sm font-bold text-noche transition-colors hover:bg-dorado-oscuro sm:inline-flex"
            >
              Matricúlate
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            className={`grid size-11 place-items-center rounded-full lg:hidden ${solid ? 'text-marino' : 'text-white'}`}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="menu-movil" className="border-t border-marino/10 bg-white px-5 pb-6 lg:hidden">
          <ul className="flex flex-col py-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block py-3 text-base font-semibold text-noche"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          {ctaHref && (
            <a
              href={ctaHref}
              onClick={() => setOpen(false)}
              className="flex justify-center rounded-full bg-dorado px-5 py-3 font-bold text-noche"
            >
              Matricúlate
            </a>
          )}
        </div>
      )}
    </header>
  );
}
