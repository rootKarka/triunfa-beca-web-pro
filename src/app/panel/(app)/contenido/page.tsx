import { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { ContentPage } from '@/components/panel/cms/ContentPage';
import { LoadingRows } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Contenido web' };

export default async function Page() {
  await requireUser(['ADMIN']);
  return <Suspense fallback={<LoadingRows />}><ContentPage /></Suspense>;
}
