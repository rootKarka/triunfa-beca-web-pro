import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { ExamsPage } from '@/components/panel/exams/ExamsPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Simulacros' };

export default async function Page() {
  await requireUser(['ADMIN', 'ASESOR', 'DOCENTE']);
  return <Suspense fallback={<LoadingRows />}><ExamsPage /></Suspense>;
}
