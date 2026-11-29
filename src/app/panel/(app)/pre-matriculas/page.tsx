import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { PreEnrollmentsPage } from '@/components/panel/pre-enrollments/PreEnrollmentsPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Pre-matrículas' };

export default async function Page() {
  await requireUser(['ADMIN', 'ASESOR']);
  return <Suspense fallback={<LoadingRows />}><PreEnrollmentsPage /></Suspense>;
}
