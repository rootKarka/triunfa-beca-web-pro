// Zona protegida del panel: exige sesión del personal y arma la estructura común.
import type { ReactNode } from 'react';
import { requireUser } from '@/lib/panel/session';
import { getContent } from '@/lib/content';
import type { Catalog } from '@/lib/panel/types';
import { Providers } from '@/components/panel/Providers';
import { PanelShell } from '@/components/panel/PanelShell';
import { CatalogProvider } from '@/components/panel/CatalogProvider';
import { PanelUserProvider } from '@/components/panel/PanelUser';

async function loadCatalog(): Promise<Catalog> {
  try {
    const { levels, services, shifts } = await getContent();
    return { levels, services, shifts };
  } catch {
    return { levels: [], services: [], shifts: [] }; // la API está despertando: los filtros quedan vacíos
  }
}

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const [user, catalog] = await Promise.all([requireUser(), loadCatalog()]);
  return (
    <Providers>
      <PanelUserProvider user={user}>
        <CatalogProvider catalog={catalog}>
          <PanelShell user={user}>{children}</PanelShell>
        </CatalogProvider>
      </PanelUserProvider>
    </Providers>
  );
}
