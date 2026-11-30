// Quién puede entrar a qué parte del panel. La API vuelve a verificar cada permiso:
// esto solo decide qué se muestra en el menú y a dónde se redirige.
export type StaffRole = 'ADMIN' | 'ASESOR' | 'DOCENTE';
export const PANEL_ROLES: StaffRole[] = ['ADMIN', 'ASESOR', 'DOCENTE'];

export const ROLE_LABELS: Record<StaffRole, string> = {
  ADMIN: 'Administración',
  ASESOR: 'Asesora',
  DOCENTE: 'Docente',
};

export type NavItem = { href: string; label: string; icon: string; roles: StaffRole[] };

export const NAVIGATION: NavItem[] = [
  { href: '/panel', label: 'Inicio', icon: 'layout-dashboard', roles: ['ADMIN', 'ASESOR'] },
  { href: '/panel/solicitudes', label: 'Solicitudes', icon: 'clipboard-list', roles: ['ADMIN', 'ASESOR'] },
  { href: '/panel/pre-matriculas', label: 'Pre-matrículas', icon: 'file-text', roles: ['ADMIN', 'ASESOR'] },
  // Primera opción del docente: entra directo a pasar lista.
  { href: '/panel/asistencia', label: 'Asistencia', icon: 'calendar-check', roles: ['ADMIN', 'ASESOR', 'DOCENTE'] },
  { href: '/panel/alumnos', label: 'Alumnos', icon: 'users', roles: ['ADMIN', 'ASESOR', 'DOCENTE'] },
  { href: '/panel/simulacros', label: 'Simulacros', icon: 'book-open-check', roles: ['ADMIN', 'ASESOR', 'DOCENTE'] },
  { href: '/panel/contenido', label: 'Contenido web', icon: 'globe', roles: ['ADMIN'] },
  { href: '/panel/usuarios', label: 'Usuarios', icon: 'user-cog', roles: ['ADMIN'] },
];

export const isStaffRole = (role: unknown): role is StaffRole => PANEL_ROLES.includes(role as StaffRole);

export const navFor = (role: StaffRole) => NAVIGATION.filter((item) => item.roles.includes(role));

// Primera página a la que entra cada rol (el docente no ve el inicio comercial).
export const homeFor = (role: StaffRole) => navFor(role)[0]?.href ?? '/panel/alumnos';

// Evita redirecciones abiertas: solo se acepta volver a una ruta interna del panel.
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!/^\/panel(\/[\w\-/]*)?(\?[\w\-=&%.]*)?$/.test(value) || value.includes('//') || value.startsWith('/panel/login') || value.startsWith('/panel/api')) return null;
  return value;
}
