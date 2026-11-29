'use client';
// Niveles, grados, servicios y turnos activos para filtros y formularios del panel.
import { createContext, useContext, type ReactNode } from 'react';
import type { Catalog } from '@/lib/panel/types';

const CatalogContext = createContext<Catalog>({ levels: [], services: [], shifts: [] });

export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);
