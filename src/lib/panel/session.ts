// Sesión del panel en el servidor de Next.js (patrón BFF).
// - Los tokens viven en cookies httpOnly: el JavaScript del navegador nunca los puede leer.
// - Las cookies solo se envían a rutas /panel (la web pública no las recibe).
// - SameSite=Lax + cabecera propia en cada envío (ver la ruta /panel/api) protegen contra CSRF.
import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { homeFor, isStaffRole, type StaffRole } from './roles';

export const ACCESS_COOKIE = 'tb_at';
export const REFRESH_COOKIE = 'tb_rt';
const COOKIE_PATH = '/panel';

export type ApiTokens = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type SessionUser = { id: string; name: string; role: StaffRole };

const baseCookie = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: COOKIE_PATH,
});

// Ambas cookies duran lo mismo que el refresh token. El access token vence a los 15 min por su
// cuenta (la API lo rechaza con TOKEN_EXPIRED y el panel lo renueva), pero se conserva para
// poder mostrar nombre y rol sin pedirlos a la API en cada página.
export async function saveSession(tokens: ApiTokens) {
  const jar = await cookies();
  const expires = new Date(tokens.refreshTokenExpiresAt);
  jar.set(ACCESS_COOKIE, tokens.accessToken, { ...baseCookie(), expires });
  jar.set(REFRESH_COOKIE, tokens.refreshToken, { ...baseCookie(), expires });
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, '', { ...baseCookie(), maxAge: 0 });
  jar.set(REFRESH_COOKIE, '', { ...baseCookie(), maxAge: 0 });
}

export async function readTokens() {
  const jar = await cookies();
  return { accessToken: jar.get(ACCESS_COOKIE)?.value, refreshToken: jar.get(REFRESH_COOKIE)?.value };
}

// Lee nombre y rol del JWT SIN verificar la firma: solo sirve para pintar el menú.
// Ningún dato se entrega por esto: cada petición de datos la valida la API con la firma.
export function decodeUser(accessToken?: string): SessionUser | null {
  if (!accessToken) return null;
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString('utf8'));
    if (typeof payload.sub !== 'string' || !isStaffRole(payload.role)) return null;
    return { id: payload.sub, name: typeof payload.name === 'string' ? payload.name : 'Equipo', role: payload.role };
  } catch {
    return null;
  }
}

export async function currentUser() {
  return decodeUser((await readTokens()).accessToken);
}

// Para páginas del panel: exige sesión y, si se indica, uno de los roles.
export async function requireUser(roles?: StaffRole[]) {
  const user = await currentUser();
  // Cookie ausente o ilegible: /panel/salir la borra y lleva al login (evita un bucle con proxy.ts).
  if (!user) redirect('/panel/salir');
  if (roles && !roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

// ── Llamadas a la API desde el servidor ──

export type ApiResponse = { status: number; body: unknown };

async function visitorIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || '';
}

export async function callApi(
  path: string,
  { method = 'GET', body, accessToken }: { method?: string; body?: string; accessToken?: string } = {},
): Promise<ApiResponse> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return { status: 503, body: { error: { code: 'CONFIG', message: 'Falta configurar API_URL' } } };
  const ip = await visitorIp();
  try {
    const response = await fetch(`${apiUrl}/api/v1/${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        // IP real del usuario, firmada, para que los límites por IP de la API funcionen por persona.
        ...(process.env.BFF_SECRET && ip ? { 'X-BFF-Secret': process.env.BFF_SECRET, 'X-Client-IP': ip } : {}),
      },
      body,
      cache: 'no-store',
      // Render (plan gratuito) puede tardar en despertar.
      signal: AbortSignal.timeout(60_000),
    });
    if (response.status === 204) return { status: 204, body: null };
    const json = await response.json().catch(() => ({}));
    return { status: response.status, body: json };
  } catch {
    return { status: 504, body: { error: { code: 'API_UNREACHABLE', message: 'No pudimos conectar con el servidor. Intenta de nuevo.' } } };
  }
}

export const apiErrorMessage = (body: unknown, fallback: string) =>
  (body as { error?: { message?: string } })?.error?.message ?? fallback;
