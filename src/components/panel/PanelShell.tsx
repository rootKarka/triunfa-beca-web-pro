'use client';
// Estructura del panel: menú lateral (según el rol), cabecera y contenido.
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronLeft, ChevronRight, KeyRound, LogOut, Menu, X } from 'lucide-react';
import { logoutAction } from '@/lib/panel/auth-actions';
import { api } from '@/lib/panel/client';
import { navFor, ROLE_LABELS, type StaffRole } from '@/lib/panel/roles';
import { initials } from '@/lib/format';
import type { DashboardData } from '@/lib/panel/types';
import { BrandMark } from './BrandMark';
import { PanelIcon } from './PanelIcon';

type User = { id: string; name: string; role: StaffRole };

const isActive = (pathname: string, href: string) => (href === '/panel' ? pathname === '/panel' : pathname === href || pathname.startsWith(`${href}/`));

export function PanelShell({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const items = navFor(user.role);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Se recuerda si el menú estaba contraído (solo preferencia visual).
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('tb-panel-collapsed') === '1'); } catch { /* sin almacenamiento */ }
  }, []);
  const toggle = () => setCollapsed((value) => {
    try { localStorage.setItem('tb-panel-collapsed', value ? '0' : '1'); } catch { /* sin almacenamiento */ }
    return !value;
  });

  useEffect(() => setMobileOpen(false), [pathname]);

  return (
    <div className="min-h-dvh">
      <a href="#panel-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-dorado focus:px-4 focus:py-2 focus:font-bold">
        Saltar al contenido
      </a>
      {mobileOpen && <div aria-hidden="true" className="fixed inset-0 z-40 bg-noche/45 md:hidden" onClick={() => setMobileOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-gradient-to-b from-noche to-marino text-celeste transition-all duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${collapsed ? 'md:w-[76px]' : 'md:w-64'}`}
      >
        <div className={`flex h-[72px] items-center border-b border-gris-azul/25 px-5 ${collapsed ? 'md:justify-center md:px-0' : 'justify-between'}`}>
          <Link href={items[0]?.href ?? '/panel'} aria-label="Academia Newton, ir al inicio del panel" className="min-w-0">
            <BrandMark compact={collapsed} light />
          </Link>
          <button type="button" className="panel-btn size-9 px-0 text-celeste hover:bg-white/10 md:hidden" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú">
            <X className="size-4" />
          </button>
          <button
            type="button" onClick={toggle}
            className={`panel-btn hidden size-9 px-0 text-celeste hover:bg-white/10 md:inline-flex ${collapsed ? 'md:hidden' : ''}`}
            aria-label="Contraer menú"
          >
            <ChevronLeft className="size-4" />
          </button>
        </div>

        <nav aria-label="Menú del panel" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          <p className={`mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-gris-azul ${collapsed ? 'md:hidden' : ''}`}>Menú</p>
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold transition-colors
                  ${active ? 'bg-white/12 text-white before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-dorado' : 'text-celeste/80 hover:bg-white/8 hover:text-white'}
                  ${collapsed ? 'md:justify-center md:px-0' : ''}`}
              >
                <PanelIcon name={item.icon} className="size-[18px] shrink-0 text-gris-azul" />
                <span className={collapsed ? 'md:hidden' : ''}>{item.label}</span>
              </Link>
            );
          })}
          {collapsed && (
            <button type="button" onClick={toggle} aria-label="Expandir menú" className="panel-btn mt-4 hidden h-11 w-full px-0 text-celeste hover:bg-white/10 md:inline-flex">
              <ChevronRight className="size-4" />
            </button>
          )}
        </nav>

        <div className={`border-t border-gris-azul/25 p-4 ${collapsed ? 'md:px-2' : ''}`}>
          <div className={`mb-3 flex items-center gap-3 ${collapsed ? 'md:justify-center' : ''}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-celeste font-display text-sm font-bold text-noche">{initials(user.name)}</span>
            <span className={`min-w-0 ${collapsed ? 'md:hidden' : ''}`}>
              <span className="block truncate text-sm font-bold text-white">{user.name}</span>
              <span className="block text-xs text-gris-azul">{ROLE_LABELS[user.role]}</span>
            </span>
          </div>
          <Link href="/panel/cuenta" title={collapsed ? 'Cambiar contraseña' : undefined} className={`panel-btn h-10 w-full justify-start text-celeste/90 hover:bg-white/10 ${collapsed ? 'md:justify-center md:px-0' : ''}`}>
            <KeyRound className="size-4 shrink-0" /><span className={collapsed ? 'md:hidden' : ''}>Mi cuenta</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" title={collapsed ? 'Cerrar sesión' : undefined} className={`panel-btn h-10 w-full justify-start text-celeste/90 hover:bg-white/10 ${collapsed ? 'md:justify-center md:px-0' : ''}`}>
              <LogOut className="size-4 shrink-0" /><span className={collapsed ? 'md:hidden' : ''}>Cerrar sesión</span>
            </button>
          </form>
        </div>
      </aside>

      <div className={`min-h-dvh transition-[padding] duration-200 ${collapsed ? 'md:pl-[76px]' : 'md:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-celeste bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="panel-btn panel-btn-outline size-10 px-0 md:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir menú">
              <Menu className="size-4" />
            </button>
            <p className="truncate font-display text-lg font-bold">{items.find((i) => isActive(pathname, i.href))?.label ?? 'Panel'}</p>
          </div>
          <div className="flex items-center gap-3">
            {user.role !== 'DOCENTE' && <Notifications />}
            <Link href="/" target="_blank" className="hidden text-sm font-bold text-acero-oscuro hover:text-noche sm:inline">Ver web ↗</Link>
          </div>
        </header>
        <main id="panel-main" className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

// Campana con pendientes reales (comparte la caché del inicio: no hace una petición extra).
function Notifications() {
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<DashboardData>('admin/dashboard'), refetchInterval: 120_000 });
  const pending = data
    ? [
        data.summary.unassignedNewLeads > 0 && { href: '/panel/solicitudes?status=NUEVO&assignedToId=none', text: `${data.summary.unassignedNewLeads} solicitudes nuevas sin asignar` },
        data.highPriority.length > 0 && { href: '/panel/solicitudes?priority=ALTA', text: `${data.highPriority.length} solicitudes con prioridad alta por atender` },
        data.summary.pendingPreEnrollments > 0 && { href: '/panel/pre-matriculas', text: `${data.summary.pendingPreEnrollments} pre-matrículas por revisar` },
      ].filter((x): x is { href: string; text: string } => Boolean(x))
    : [];

  return (
    <div className="relative">
      <button
        type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        aria-label={`Pendientes${pending.length ? `: ${pending.length}` : ''}`}
        className="panel-btn panel-btn-outline relative size-10 px-0"
      >
        <Bell className="size-[18px]" />
        {pending.length > 0 && <span className="absolute -right-1 -top-1 grid size-[18px] place-items-center rounded-full bg-alerta text-[10px] font-bold text-white">{pending.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-celeste bg-white shadow-xl">
          <p className="border-b border-celeste px-4 py-3 font-display font-bold">Pendientes</p>
          {pending.length ? (
            pending.map((p) => (
              <Link key={p.href} href={p.href} onClick={() => setOpen(false)} className="block border-b border-celeste px-4 py-3 text-sm last:border-0 hover:bg-fondo">{p.text}</Link>
            ))
          ) : (
            <p className="px-4 py-3 text-sm text-acero-oscuro">Todo al día.</p>
          )}
        </div>
      )}
    </div>
  );
}
