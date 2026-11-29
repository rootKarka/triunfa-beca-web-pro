'use client';

// Enlace "Solicitar información" de cada nivel: baja al formulario con ese nivel ya elegido,
// sin recargar la página (avisa al formulario con un evento del navegador).
import type { ReactNode } from 'react';

export const LEVEL_EVENT = 'triunfa:nivel';

export function LevelLink({ slug, className, children }: { slug: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={`?nivel=${slug}#informes`}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        window.history.replaceState(null, '', `?nivel=${slug}#informes`);
        window.dispatchEvent(new CustomEvent(LEVEL_EVENT, { detail: slug }));
        document.getElementById('informes')?.scrollIntoView({ behavior: 'smooth' });
      }}
    >
      {children}
    </a>
  );
}
