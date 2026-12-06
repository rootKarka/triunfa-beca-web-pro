// Datos estructurados para Google (schema.org): la academia como organización educativa
// y las preguntas frecuentes. Ayudan a que Google muestre dirección, teléfono y preguntas en los resultados.
import type { PublicContent } from '@/lib/types';
import { siteUrl } from '@/lib/format';

// Evita que un texto del CMS pueda cerrar la etiqueta <script>.
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

export function JsonLd({ data }: { data: PublicContent }) {
  const { settings, faqs } = data;
  const [city, region] = (settings.city ?? '').split(',').map((part) => part.trim());

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'Academia Newton',
    url: siteUrl(),
    logo: `${siteUrl()}/logo.png`,
    ...(settings.slogan ? { slogan: settings.slogan } : {}),
    ...(settings.phone ? { telephone: `+51 ${settings.phone}` } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      ...(city ? { addressLocality: city } : {}),
      ...(region ? { addressRegion: region } : {}),
      addressCountry: 'PE',
    },
    sameAs: [settings.facebookUrl, settings.instagramUrl, settings.tiktokUrl].filter(Boolean),
  };

  const faqPage = faqs.length > 0 && {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(organization) }} />
      {faqPage && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(faqPage) }} />}
    </>
  );
}
