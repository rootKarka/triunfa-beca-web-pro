// POST /panel/api/session → renueva la sesión con el refresh token de la cookie.
// El navegador lo llama UNA sola vez aunque haya varias peticiones o pestañas esperando
// (ver lib/panel/client.ts): la API cierra todas las sesiones si ve un refresh token reutilizado.
import { NextResponse, type NextRequest } from 'next/server';
import { callApi, clearSession, readTokens, saveSession, type ApiTokens } from '@/lib/panel/session';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (request.headers.get('x-panel-request') !== '1' || (origin && origin !== request.nextUrl.origin)) {
    return NextResponse.json({ error: { code: 'CSRF', message: 'Solicitud no permitida' } }, { status: 403 });
  }

  const { refreshToken } = await readTokens();
  if (!refreshToken) return NextResponse.json({ error: { code: 'NO_SESSION', message: 'Inicia sesión' } }, { status: 401 });

  const result = await callApi('auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  if (result.status === 200) {
    await saveSession((result.body as { data: ApiTokens }).data);
    return NextResponse.json({ data: { ok: true } }, { headers: { 'Cache-Control': 'no-store' } });
  }
  // 401: sesión vencida o revocada → se borra. Otros errores (API dormida): se conserva para reintentar.
  if (result.status === 401) await clearSession();
  return NextResponse.json(result.body, { status: result.status });
}
