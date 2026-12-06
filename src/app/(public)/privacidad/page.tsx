// Política de privacidad (Ley N.° 29733, Ley de Protección de Datos Personales del Perú).
// ⚠️ Texto base para el proyecto: el cliente debe revisarlo y completarlo antes de usar la web con datos reales.
import type { Metadata } from 'next';
import { getContent } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Cómo Academia Newton recopila, usa y protege tus datos personales.',
  alternates: { canonical: '/privacidad' },
};

export default async function PrivacyPage() {
  const { settings } = await getContent();

  return (
    <article className="mx-auto max-w-3xl px-5 pt-32 pb-24 md:px-8">
      <h1 className="font-display text-4xl font-extrabold text-noche">Política de privacidad</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-noche/85 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-noche">
        <p>
          En Academia Newton protegemos los datos personales que nos confías, de acuerdo con la Ley N.° 29733,
          Ley de Protección de Datos Personales, y su reglamento.
        </p>

        <h2>Qué datos recopilamos</h2>
        <p>
          Cuando llenas el formulario de informes o de pre-matrícula, recopilamos los datos que tú mismo nos
          proporcionas: nombres y apellidos, DNI, fecha de nacimiento, celular, correo electrónico, nivel y servicio
          de interés y, en el caso de estudiantes, los datos de su padre, madre o apoderado.
        </p>

        <h2>Para qué los usamos</h2>
        <p>
          Solo para comunicarnos contigo sobre la información que solicitaste, gestionar tu matrícula y brindarte
          nuestros servicios educativos. No vendemos ni compartimos tus datos con terceros para fines comerciales.
        </p>

        <h2>Datos de menores de edad</h2>
        <p>
          Los datos de estudiantes menores de edad se registran con la autorización de su padre, madre o apoderado.
        </p>

        <h2>Asistente virtual</h2>
        <p>
          Nuestro asistente virtual usa inteligencia artificial para responder preguntas generales sobre la academia.
          No ingreses en el chat datos sensibles que no sean necesarios para tu consulta.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Puedes solicitar el acceso, la rectificación, la cancelación u oposición al uso de tus datos (derechos ARCO)
          escribiéndonos{settings.email ? <> a <a className="font-semibold text-marino underline" href={`mailto:${settings.email}`}>{settings.email}</a></> : null}
          {settings.phone ? <> o al {settings.phone}</> : null}.
        </p>
      </div>
    </article>
  );
}
