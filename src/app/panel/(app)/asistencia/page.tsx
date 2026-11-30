import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { AttendancePage } from '@/components/panel/attendance/AttendancePage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Asistencia' };

// El asesor entra en modo lectura; marcar es solo para docente y admin (la API lo vuelve a verificar).
export default async function Page() {
  await requireUser(['ADMIN', 'ASESOR', 'DOCENTE']);
  return <Suspense fallback={<LoadingRows />}><AttendancePage /></Suspense>;
}
