import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { Dashboard } from '@/components/panel/dashboard/Dashboard';

export const metadata: Metadata = { title: 'Inicio' };

export default async function DashboardPage() {
  const user = await requireUser(['ADMIN', 'ASESOR']);
  return <Dashboard firstName={user.name.split(' ')[0]} />;
}
