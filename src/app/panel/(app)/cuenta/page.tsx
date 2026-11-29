import type { Metadata } from 'next';
import { requireUser } from '@/lib/panel/session';
import { ROLE_LABELS } from '@/lib/panel/roles';
import { ChangePasswordForm } from '@/components/panel/account/ChangePasswordForm';
import { PageHeader } from '@/components/panel/ui/States';

export const metadata: Metadata = { title: 'Mi cuenta' };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Mi cuenta" description={`${user.name} · ${ROLE_LABELS[user.role]}`} />
      <ChangePasswordForm />
    </div>
  );
}
