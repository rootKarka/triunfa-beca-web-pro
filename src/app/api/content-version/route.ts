// GET /api/content-version → { version }. Lee la caché de Next (no llama a la API de Render
// salvo que el contenido se haya revalidado), así que consultarla seguido es barato.
import { getContent } from '@/lib/content';
import { contentVersion } from '@/lib/content-version';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const version = contentVersion(await getContent());
    return Response.json({ version }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ version: null }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
