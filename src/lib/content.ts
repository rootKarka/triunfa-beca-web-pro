// Carga el contenido de la web desde la API.
// - Se guarda en caché con la etiqueta "content": la página es estática y rápida.
// - Cuando el admin edita algo, la API llama a /api/revalidate y esta caché expira al instante.
// - revalidate: 3600 es la red de seguridad: aunque el aviso falle, se refresca cada hora.
import 'server-only';
import { cache } from 'react';
import type { PublicContent } from './types';

export const CONTENT_TAG = 'content';

export const getContent = cache(async (): Promise<PublicContent> => {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) throw new Error('Falta la variable de entorno API_URL');

  const response = await fetch(`${apiUrl}/api/v1/public/content`, {
    next: { tags: [CONTENT_TAG], revalidate: 3600 },
  });
  if (!response.ok) {
    throw new Error(`La API respondió ${response.status} al pedir el contenido`);
  }
  const { data } = (await response.json()) as { data: PublicContent };
  return data;
});
