'use server';
// Login y logout del panel (Server Actions). Las credenciales van del navegador al servidor
// de Next.js y de ahí a la API: los tokens resultantes se guardan solo en cookies httpOnly.
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apiErrorMessage, callApi, clearSession, readTokens, saveSession, type ApiTokens } from './session';
import { homeFor, isStaffRole, safeNext } from './roles';

export type LoginState = { error?: string; email?: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Escribe un correo válido'),
  password: z.string().min(1, 'Escribe tu contraseña').max(128),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get('email'), password: formData.get('password') });
  const email = String(formData.get('email') ?? '');
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, email };

  const result = await callApi('auth/login', { method: 'POST', body: JSON.stringify(parsed.data) });
  if (result.status !== 200) {
    const message =
      result.status === 429
        ? 'Demasiados intentos. Espera unos minutos antes de volver a intentar.'
        : apiErrorMessage(result.body, 'No pudimos iniciar sesión. Intenta de nuevo.');
    return { error: message, email };
  }

  const data = (result.body as { data: ApiTokens & { user: { role: string } } }).data;
  // Alumnos y apoderados usan la app móvil, no el panel: se cierra la sesión recién creada.
  if (!isStaffRole(data.user.role)) {
    await callApi('auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: data.refreshToken }) });
    return { error: 'Tu cuenta es de alumno o apoderado: ingresa desde la app de Academia Newton.', email };
  }

  await saveSession(data);
  redirect(safeNext(formData.get('next')) ?? homeFor(data.user.role));
}

export async function logoutAction() {
  const { refreshToken } = await readTokens();
  if (refreshToken) await callApi('auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  await clearSession();
  redirect('/panel/login');
}
