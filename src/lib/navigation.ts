// Enlaces del menú: solo aparecen las secciones que el admin tiene visibles.
import type { PageSection } from './types';

const NAV_LABELS: Record<string, string> = {
  ingresantes: 'Ingresantes',
  niveles: 'Niveles',
  beca18: 'Beca 18',
  talleres: 'Talleres',
  horarios: 'Horarios',
  'preguntas-frecuentes': 'Preguntas',
  contacto: 'Contacto',
};

export type NavLink = { href: string; label: string };

export function buildNav(sections: PageSection[]): NavLink[] {
  return sections
    .filter((section) => NAV_LABELS[section.key])
    .map((section) => ({ href: `/#${section.key}`, label: NAV_LABELS[section.key] }));
}

export function hasSection(sections: PageSection[], key: string) {
  return sections.some((section) => section.key === key);
}
