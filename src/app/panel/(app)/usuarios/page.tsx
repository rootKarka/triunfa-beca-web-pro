import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { StaffPage } from '@/components/panel/staff/StaffPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Usuarios' };

export default async function Page() {
  await requireUser(['ADMIN']);
  return <Suspense fallback={<LoadingRows />}><StaffPage /></Suspense>;
}
