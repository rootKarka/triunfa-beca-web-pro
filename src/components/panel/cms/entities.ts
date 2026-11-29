// Configuración de cada tabla editable del contenido. Los límites son los de la API
// (api/src/modules/cms/cms.schemas.js), para avisar antes de enviar.
import type { MediaFolder } from '@/lib/panel/media';

export type EntityField =
  | { name: string; type: 'text' | 'textarea'; label: string; min?: number; max: number; required?: boolean; nullable?: boolean; placeholder?: string; hint?: string }
  | { name: string; type: 'number'; label: string; min: number; max: number; required?: boolean }
  | { name: string; type: 'time'; label: string; required?: boolean }
  | { name: string; type: 'slug'; label: string; from: string }
  | { name: string; type: 'image'; label: string; folder: MediaFolder }
  | { name: string; type: 'icon'; label: string };

export type EntityConfig = {
  entity: 'admittedStudents' | 'workshops' | 'faqs' | 'levels' | 'grades' | 'services' | 'shifts';
  title: string;
  singular: string;
  description: string;
  toggle: 'isPublished' | 'isActive';
  fields: EntityField[];
  title_of: (row: Record<string, unknown>) => string;
  subtitle_of?: (row: Record<string, unknown>) => string;
  image_of?: (row: Record<string, unknown>) => string | null;
  sortable?: boolean;
};

export const ENTITY_CONFIGS: Record<EntityConfig['entity'], EntityConfig> = {
  admittedStudents: {
    entity: 'admittedStudents', title: 'Ingresantes', singular: 'ingresante', toggle: 'isPublished', sortable: true,
    description: 'Alumnos que ingresaron a la universidad. Se muestran en la sección "Nuestros ingresantes" (los más recientes primero).',
    fields: [
      { name: 'fullName', type: 'text', label: 'Nombre completo', min: 2, max: 100, required: true },
      { name: 'university', type: 'text', label: 'Universidad', min: 2, max: 100, required: true },
      { name: 'career', type: 'text', label: 'Carrera', min: 2, max: 100, required: true },
      { name: 'year', type: 'number', label: 'Año de ingreso', min: 2000, max: 2100, required: true },
      { name: 'photoUrl', type: 'image', label: 'Foto', folder: 'ingresantes' },
      { name: 'quote', type: 'textarea', label: 'Frase (opcional)', max: 200, nullable: true, hint: 'Una frase corta del ingresante.' },
    ],
    title_of: (r) => String(r.fullName),
    subtitle_of: (r) => `${r.university} · ${r.career} · ${r.year}`,
    image_of: (r) => (r.photoUrl as string | null) ?? null,
  },
  workshops: {
    entity: 'workshops', title: 'Talleres', singular: 'taller', toggle: 'isPublished', sortable: true,
    description: 'Actividades de los sábados que aparecen en la sección "Talleres".',
    fields: [
      { name: 'name', type: 'text', label: 'Nombre', min: 2, max: 60, required: true },
      { name: 'description', type: 'textarea', label: 'Descripción', min: 5, max: 200, required: true },
      { name: 'schedule', type: 'text', label: 'Horario', min: 2, max: 60, required: true, placeholder: 'Sábados de 9:00 a 11:00 a. m.' },
      { name: 'imageUrl', type: 'image', label: 'Foto', folder: 'talleres' },
    ],
    title_of: (r) => String(r.name),
    subtitle_of: (r) => String(r.schedule ?? ''),
    image_of: (r) => (r.imageUrl as string | null) ?? null,
  },
  faqs: {
    entity: 'faqs', title: 'Preguntas frecuentes', singular: 'pregunta', toggle: 'isPublished', sortable: true,
    description: 'También las usa el asistente de IA para responder en el chat de la web.',
    fields: [
      { name: 'question', type: 'text', label: 'Pregunta', min: 5, max: 200, required: true },
      { name: 'answer', type: 'textarea', label: 'Respuesta', min: 5, max: 1000, required: true },
    ],
    title_of: (r) => String(r.question),
    subtitle_of: (r) => String(r.answer ?? '').slice(0, 110),
  },
  levels: {
    entity: 'levels', title: 'Niveles', singular: 'nivel', toggle: 'isActive', sortable: true,
    description: 'Inicial, Primaria, Secundaria, Preuniversitario… Aparecen en la web y en los formularios.',
    fields: [
      { name: 'name', type: 'text', label: 'Nombre', min: 2, max: 60, required: true },
      { name: 'slug', type: 'slug', label: 'Identificador', from: 'name' },
      { name: 'description', type: 'textarea', label: 'Descripción', min: 5, max: 300, required: true },
      { name: 'icon', type: 'icon', label: 'Ícono' },
      { name: 'imageUrl', type: 'image', label: 'Foto', folder: 'niveles' },
    ],
    title_of: (r) => String(r.name),
    subtitle_of: (r) => ((r.grades as { name: string }[] | undefined) ?? []).map((g) => g.name).join(' · ') || 'Sin grados',
    image_of: (r) => (r.imageUrl as string | null) ?? null,
  },
  grades: {
    entity: 'grades', title: 'Grados', singular: 'grado', toggle: 'isActive', sortable: true,
    description: 'Grados de cada nivel (se eligen en el formulario de matrícula).',
    fields: [{ name: 'name', type: 'text', label: 'Nombre', min: 1, max: 60, required: true, placeholder: '1.° de secundaria' }],
    title_of: (r) => String(r.name),
  },
  services: {
    entity: 'services', title: 'Servicios', singular: 'servicio', toggle: 'isActive', sortable: true,
    description: 'Reforzamiento, preparación preuniversitaria, asesoría Beca 18…',
    fields: [
      { name: 'name', type: 'text', label: 'Nombre', min: 2, max: 80, required: true },
      { name: 'slug', type: 'slug', label: 'Identificador', from: 'name' },
      { name: 'description', type: 'textarea', label: 'Descripción (opcional)', max: 300, nullable: true },
    ],
    title_of: (r) => String(r.name),
    subtitle_of: (r) => String(r.description ?? ''),
  },
  shifts: {
    entity: 'shifts', title: 'Turnos', singular: 'turno', toggle: 'isActive', sortable: true,
    description: 'Horarios de clase que se muestran en la web y se eligen al matricularse.',
    fields: [
      { name: 'name', type: 'text', label: 'Nombre', min: 2, max: 40, required: true, placeholder: 'Mañana' },
      { name: 'slug', type: 'slug', label: 'Identificador', from: 'name' },
      { name: 'days', type: 'text', label: 'Días', min: 2, max: 60, required: true, placeholder: 'Lunes a viernes' },
      { name: 'startTime', type: 'time', label: 'Hora de inicio', required: true },
      { name: 'endTime', type: 'time', label: 'Hora de fin', required: true },
    ],
    title_of: (r) => String(r.name),
    subtitle_of: (r) => `${r.days} · ${r.startTime}–${r.endTime}`,
  },
};

// "Preparación Beca 18" → "preparacion-beca-18"
export const slugify = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
