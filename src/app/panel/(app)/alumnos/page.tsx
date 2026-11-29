import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { StudentsPage } from '@/components/panel/students/StudentsPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Alumnos' };

export default async function Page() {
  await requireUser(['ADMIN', 'ASESOR', 'DOCENTE']);
  return <Suspense fallback={<LoadingRows />}><StudentsPage /></Suspense>;
}
