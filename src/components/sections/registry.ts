// Registro de secciones: clave del CMS → componente.
// page.tsx recorre las secciones visibles en el orden que define el admin y busca aquí su componente.
// Para agregar una sección: se define en la API (cms/sections/definitions.js) y se registra aquí.
import type { ComponentType } from 'react';
import type { PageSection, SectionProps } from '@/lib/types';
import { Hero } from './Hero';
import { Admitted } from './Admitted';
import { WhyUs } from './WhyUs';
import { Levels } from './Levels';
import { Beca18 } from './Beca18';
import { Workshops } from './Workshops';
import { Schedule } from './Schedule';
import { Faq } from './Faq';
import { Enrollment, InfoForm } from './FormSections';
import { Contact } from './Contact';

// Secciones con fondo propio (oscuro): no entran en la alternancia blanco/celeste.
const OWN_BACKGROUND = new Set(['hero', 'beca18']);

// Alterna blanco y celeste según la posición real, así el diseño se mantiene aunque el admin reordene.
// Una sección oscura reinicia la alternancia: la siguiente siempre es blanca.
export function withTones(sections: PageSection[]) {
  let next: 'white' | 'soft' = 'white';
  return sections.map((section) => {
    if (OWN_BACKGROUND.has(section.key)) {
      next = 'white';
      return { section, tone: 'white' as const };
    }
    const tone = next;
    next = next === 'white' ? 'soft' : 'white';
    return { section, tone };
  });
}

export const SECTION_COMPONENTS: Record<string, ComponentType<SectionProps>> = {
  hero: Hero,
  ingresantes: Admitted,
  'por-que-elegirnos': WhyUs,
  niveles: Levels,
  beca18: Beca18,
  talleres: Workshops,
  horarios: Schedule,
  'preguntas-frecuentes': Faq,
  informes: InfoForm,
  matricula: Enrollment,
  contacto: Contact,
};
