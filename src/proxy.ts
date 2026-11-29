// Next.js 16: "proxy" reemplaza a "middleware". Se ejecuta antes de cada página del panel.
// Solo revisa que exista la cookie de sesión (rápido, sin llamar a la API):
// la validez real del token la comprueba la API en cada petición de datos.
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has('tb_rt');
  const isLogin = pathname === '/panel/login';

  if (!hasSession && !isLogin) {
    const url = new URL('/panel/login', request.url);
    if (pathname !== '/panel') url.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (hasSession && isLogin) return NextResponse.redirect(new URL('/panel', request.url));
  return NextResponse.next();
}

export const config = {
  // Las rutas /panel/api responden 401 por su cuenta (no se redirige una llamada de datos).
  matcher: ['/panel', '/panel/((?!api/).*)'],
};
