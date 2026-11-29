// Puente (BFF) entre el panel y la API: /panel/api/admin/leads → API /api/v1/admin/leads.
// - Agrega el access token desde la cookie httpOnly (el navegador nunca lo ve).
// - Solo deja pasar rutas del panel (lista blanca).
// - Protege contra CSRF: todo envío que cambia datos debe traer la cabecera X-Panel-Request
//   (un sitio ajeno no puede agregarla sin permiso CORS) y venir del mismo origen.
import { NextResponse, type NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { CONTENT_TAG } from '@/lib/content';
import { callApi, clearSession, readTokens, saveSession, type ApiTokens } from '@/lib/panel/session';

const ALLOWED = [/^admin\/[\w\-/]+$/, /^attendance\/manual$/, /^auth\/me$/, /^auth\/change-password$/, /^auth\/logout-all$/];
const MAX_BODY = 512 * 1024;

const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });

async function handle(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const path = segments.join('/');
  if (segments.some((s) => s === '..' || s === '.') || !ALLOWED.some((rule) => rule.test(path))) {
    return fail(404, 'NOT_FOUND', 'Ruta no encontrada');
  }

  const method = request.method;
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (request.headers.get('x-panel-request') !== '1' || (origin && origin !== request.nextUrl.origin)) {
      return fail(403, 'CSRF', 'Solicitud no permitida');
    }
  }

  const { accessToken } = await readTokens();
  if (!accessToken) return fail(401, 'NO_SESSION', 'Inicia sesión para continuar');

  let body: string | undefined;
  if (method !== 'GET' && method !== 'DELETE') {
    body = await request.text();
    if (body.length > MAX_BODY) return fail(413, 'TOO_LARGE', 'El contenido es demasiado grande');
    if (!body) body = '{}';
  }

  const result = await callApi(`${path}${request.nextUrl.search}`, { method, body, accessToken });

  // Casos especiales que tocan la sesión.
  if (path === 'auth/change-password' && result.status === 200) {
    const data = (result.body as { data: ApiTokens & { message: string } }).data;
    await saveSession(data);
    return NextResponse.json({ data: { message: data.message } });
  }
  if (path === 'auth/logout-all' && result.status === 204) {
    await clearSession();
  }

  // Cambio en el contenido de la web: como el panel vive en la misma app que la web pública,
  // se refresca la caché aquí mismo (funciona en local y en Vercel sin esperar el aviso de la API).
  const changedContent = method !== 'GET' && path.startsWith('admin/cms/') && !path.startsWith('admin/cms/media/');
  if (changedContent && result.status >= 200 && result.status < 300) {
    revalidateTag(CONTENT_TAG, { expire: 0 });
  }

  if (result.status === 204) return new NextResponse(null, { status: 204 });
  return NextResponse.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store' } });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
