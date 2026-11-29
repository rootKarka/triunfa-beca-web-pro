import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { LeadsPage } from '@/components/panel/leads/LeadsPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Solicitudes' };

export default async function SolicitudesPage() {
  await requireUser(['ADMIN', 'ASESOR']);
  return (
    <Suspense fallback={<LoadingRows />}>
      <LeadsPage />
    </Suspense>
  );
}
