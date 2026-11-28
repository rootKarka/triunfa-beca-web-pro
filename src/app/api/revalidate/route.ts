// La API llama aquí cuando el admin edita contenido: la caché expira al instante
// y la siguiente visita ya ve la versión nueva.
// Protegido con REVALIDATE_SECRET (el mismo valor en la API y en la web).
import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { CONTENT_TAG } from '@/lib/content';

const ALLOWED_TAGS = new Set([CONTENT_TAG]);

function validSecret(received: string | null) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  // Comparación en tiempo constante: no revela por cuánto se equivocó un intento.
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!validSecret(request.headers.get('x-revalidate-secret'))) {
    return Response.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { tags?: unknown };
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => ALLOWED_TAGS.has(t)) : [];
  if (tags.length === 0) {
    return Response.json({ error: 'No se indicó ninguna etiqueta válida' }, { status: 400 });
  }

  // Aviso desde un servicio externo: se usa { expire: 0 } para no servir la versión vieja ni una vez.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags, at: new Date().toISOString() });
}
