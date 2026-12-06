// Página de inicio: dibuja las secciones visibles en el orden que define el admin en el CMS.
import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { SECTION_COMPONENTS, withTones } from '@/components/sections/registry';
import { JsonLd } from '@/components/site/JsonLd';

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getContent();
  const title = seo?.metaTitle ?? 'Academia Newton';
  const description = seo?.metaDescription;
  const ogImage = seo?.ogImage?.url;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'es_PE',
      siteName: 'Academia Newton',
      title,
      description,
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630 }] } : {}),
    },
  };
}

export default async function HomePage() {
  const data = await getContent();

  return (
    <>
      {withTones(data.sections).map(({ section, tone }) => {
        const Component = SECTION_COMPONENTS[section.key];
        // Si la API tiene una sección que la web aún no conoce, se omite en vez de romper la página.
        return Component ? <Component key={section.key} content={section.content} data={data} tone={tone} /> : null;
      })}
      <JsonLd data={data} />
    </>
  );
}
