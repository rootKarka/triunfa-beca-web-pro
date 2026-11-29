// Tipos del contenido que devuelve GET /api/v1/public/content.

export type ImageValue = { url: string; alt?: string; publicId?: string };
export type ButtonValue = { label: string; href: string };
export type IconName = string;

export type Level = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: IconName | null;
  imageUrl: string | null;
  grades: { id: string; name: string }[];
};
export type Service = { id: string; slug: string; name: string; description: string | null };
export type Shift = { id: string; slug: string; name: string; days: string; startTime: string; endTime: string };
export type Workshop = { id: string; name: string; description: string; imageUrl: string | null; schedule: string };
export type AdmittedStudent = {
  id: string;
  fullName: string;
  university: string;
  career: string;
  year: number;
  photoUrl: string | null;
  quote: string | null;
};
export type Faq = { id: string; question: string; answer: string };

export type Settings = Partial<{
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  addressReference: string;
  city: string;
  slogan: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  mapsUrl: string;
}>;

export type DataSource = 'levels' | 'workshops' | 'admittedStudents' | 'shifts' | 'faqs' | null;

// El contenido de cada sección lo define la API (src/modules/cms/sections/definitions.js).
export type SectionContent = Record<string, any>;
export type PageSection = { key: string; dataSource: DataSource; content: SectionContent };

export type Seo = { metaTitle: string; metaDescription: string; ogImage?: ImageValue } | null;

// Textos del asistente (editables en el CMS). null = el admin lo apagó.
export type AssistantContent = {
  title: string;
  welcome: string;
  placeholder: string;
  quickReplies: { text: string }[];
} | null;

export type PublicContent = {
  levels: Level[];
  services: Service[];
  shifts: Shift[];
  workshops: Workshop[];
  admittedStudents: AdmittedStudent[];
  faqs: Faq[];
  settings: Settings;
  sections: PageSection[];
  seo: Seo;
  assistant: AssistantContent;
};

// Lo que recibe cada componente de sección.
// tone: fondo calculado por la página según la posición, para alternar blanco y celeste aunque el admin reordene.
export type SectionProps = { content: SectionContent; data: PublicContent; tone: 'white' | 'soft' };
