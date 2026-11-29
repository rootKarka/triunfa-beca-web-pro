'use client';
// Usuario del panel disponible en cualquier componente (solo para mostrar u ocultar botones;
// los permisos reales los aplica la API).
import { createContext, useContext, type ReactNode } from 'react';
import type { StaffRole } from '@/lib/panel/roles';

export type PanelUserValue = { id: string; name: string; role: StaffRole };

const PanelUserContext = createContext<PanelUserValue | null>(null);

export function PanelUserProvider({ user, children }: { user: PanelUserValue; children: ReactNode }) {
  return <PanelUserContext.Provider value={user}>{children}</PanelUserContext.Provider>;
}

export function usePanelUser() {
  const user = useContext(PanelUserContext);
  if (!user) throw new Error('usePanelUser debe usarse dentro de PanelUserProvider');
  return user;
}
