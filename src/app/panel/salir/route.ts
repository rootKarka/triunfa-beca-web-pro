// Limpia una sesión inválida o vencida y lleva al login (conservando a dónde quería volver).
// Solo borra cookies del propio navegador (no llama a la API), así que no necesita protección CSRF.
import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/panel/session';
import { safeNext } from '@/lib/panel/roles';

export function GET(request: NextRequest) {
  const url = new URL('/panel/login', request.url);
  const next = safeNext(request.nextUrl.searchParams.get('next'));
  if (next) url.searchParams.set('next', next);
  const response = NextResponse.redirect(url);
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) response.cookies.set(name, '', { path: '/panel', maxAge: 0 });
  return response;
}
