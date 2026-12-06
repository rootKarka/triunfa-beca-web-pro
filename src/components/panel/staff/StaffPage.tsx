'use client';
// Cuentas del personal: crear asesoras y docentes, editar, activar/desactivar y restablecer contraseña.
// Las reglas (quién se puede modificar, cierre de sesiones) las aplica la API; aquí solo se reflejan.
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Pencil, Plus, Power, TriangleAlert } from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/panel/client';
import { useUrlFilters } from '@/lib/panel/useUrlFilters';
import { formatDateTime, timeAgo } from '@/lib/panel/labels';
import type { StaffAccount, StaffRoleName } from '@/lib/panel/types';
import { initials } from '@/lib/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog, Dialog } from '../ui/Dialog';
import { FilterSelect, TextInput } from '../ui/Field';
import { EmptyState, ErrorState, LoadingRows, PageHeader } from '../ui/States';
import { useToast } from '../ui/Toast';
import { usePanelUser } from '../PanelUser';

const ROLE: Record<StaffRoleName, { label: string; tone: 'info' | 'exito' | 'neutro'; description: string }> = {
  ADMIN: { label: 'Administración', tone: 'neutro', description: 'Acceso total. No se modifica desde el panel.' },
  ASESOR: { label: 'Asesora', tone: 'info', description: 'Atiende solicitudes y pre-matrículas; ve alumnos y simulacros.' },
  DOCENTE: { label: 'Docente', tone: 'exito', description: 'Ve alumnos, marca asistencia y registra notas de simulacros.' },
};
const KEY = ['staff-accounts'];

type Credential = { title: string; email: string; password: string; message: string };

export function StaffPage() {
  const { values, set } = useUrlFilters(['role', 'status'] as const);
  const me = usePanelUser();
  const client = useQueryClient();
  const toast = useToast();
  const query = { role: values.role || undefined, status: values.status || undefined };
  const list = useQuery({ queryKey: [...KEY, query], queryFn: () => api.get<StaffAccount[]>('admin/staff', query) });

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffAccount | null>(null);
  const [toggling, setToggling] = useState<StaffAccount | null>(null);
  const [resetting, setResetting] = useState<StaffAccount | null>(null);
  const [credential, setCredential] = useState<Credential | null>(null);

  const refresh = () => {
    client.invalidateQueries({ queryKey: KEY });
    client.invalidateQueries({ queryKey: ['staff'] }); // selector "Asignar a" de Solicitudes
  };
  const patch = useMutation({ mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => api.patch<StaffAccount>(`admin/staff/${id}`, body), onSuccess: refresh });
  const reset = useMutation({ mutationFn: (id: string) => api.post<{ temporaryPassword: string; message: string }>(`admin/staff/${id}/reset-password`), onSuccess: refresh });

  async function onToggle() {
    if (!toggling) return;
    try {
      await patch.mutateAsync({ id: toggling.id, body: { isActive: !toggling.isActive } });
      toast.success(toggling.isActive ? `${toggling.fullName} ya no puede ingresar. Se cerraron sus sesiones.` : `${toggling.fullName} puede volver a ingresar.`);
    } catch (error) { toast.error(errorMessage(error)); }
    setToggling(null);
  }

  async function onReset() {
    if (!resetting) return;
    try {
      const result = await reset.mutateAsync(resetting.id);
      setCredential({ title: 'Contraseña restablecida', email: resetting.email, password: result.temporaryPassword, message: result.message });
    } catch (error) { toast.error(errorMessage(error)); }
    setResetting(null);
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description="Cuentas del personal de la academia. Alumnos y apoderados reciben su acceso al aprobar la pre-matrícula."
        actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" />Nueva cuenta</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <FilterSelect label="Rol" allLabel="Todos los roles" value={values.role} onChange={(e) => set({ role: e.target.value })}
          options={(Object.keys(ROLE) as StaffRoleName[]).map((r) => ({ value: r, label: ROLE[r].label }))} />
        <FilterSelect label="Estado" allLabel="Activas e inactivas" value={values.status} onChange={(e) => set({ status: e.target.value })}
          options={[{ value: 'ACTIVO', label: 'Activas' }, { value: 'INACTIVO', label: 'Inactivas' }]} />
      </div>

      <div className="panel-card overflow-hidden">
        {list.data ? (
          list.data.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-celeste bg-fondo text-xs uppercase tracking-wide text-acero-oscuro">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-bold">Persona</th>
                    <th scope="col" className="px-3 py-3 font-bold">Rol</th>
                    <th scope="col" className="px-3 py-3 font-bold">Estado</th>
                    <th scope="col" className="px-3 py-3 font-bold">Último ingreso</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-celeste">
                  {list.data.map((u) => {
                    const isMe = u.id === me.id;
                    return (
                      <tr key={u.id} className={u.isActive ? '' : 'bg-fondo/70'}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className={`grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${u.isActive ? 'bg-celeste' : 'bg-gris-azul/30 text-acero-oscuro'}`}>{initials(u.fullName)}</span>
                            <span className="min-w-0">
                              <span className="block font-bold">{u.fullName}{isMe && <span className="ml-2 text-xs font-semibold text-acero-oscuro">(tú)</span>}</span>
                              <span className="block truncate text-xs text-acero-oscuro">{u.email}</span>
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <Badge tone={ROLE[u.role].tone}>{ROLE[u.role].label}</Badge>
                          {u.role === 'ASESOR' && u.openLeads > 0 && <p className="mt-1 text-xs text-acero-oscuro">{u.openLeads} solicitudes abiertas</p>}
                        </td>
                        <td className="px-3 py-3.5">{u.isActive ? <Badge tone="exito">Activa</Badge> : <Badge tone="neutro">Inactiva</Badge>}</td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-acero-oscuro" title={u.lastLoginAt ? formatDateTime(u.lastLoginAt) : undefined}>
                          {u.lastLoginAt ? timeAgo(u.lastLoginAt) : 'Nunca'}
                        </td>
                        <td className="px-5 py-3.5">
                          {u.manageable && !isMe ? (
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="outline" onClick={() => setEditing(u)}><Pencil className="size-4" />Editar</Button>
                              {u.isActive && <Button size="sm" variant="ghost" onClick={() => setResetting(u)}><KeyRound className="size-4" />Contraseña</Button>}
                              <Button size="sm" variant="ghost" className={u.isActive ? 'text-alerta' : 'text-exito'} onClick={() => setToggling(u)}>
                                <Power className="size-4" />{u.isActive ? 'Desactivar' : 'Activar'}
                              </Button>
                            </div>
                          ) : (
                            <p className="text-right text-xs text-acero-oscuro">{isMe ? 'Tu contraseña se cambia en "Mi cuenta"' : 'Sin acciones'}</p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No hay cuentas con esos filtros" />
        ) : list.isPending ? <LoadingRows /> : <ErrorState error={list.error} onRetry={() => list.refetch()} />}
      </div>

      {creating && (
        <AccountForm
          onClose={() => setCreating(false)}
          onCreated={(c) => { setCreating(false); refresh(); setCredential(c); }}
        />
      )}
      {editing && <AccountForm account={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />}

      <ConfirmDialog
        open={Boolean(toggling)} onClose={() => setToggling(null)} onConfirm={onToggle} loading={patch.isPending}
        danger={toggling?.isActive} confirmLabel={toggling?.isActive ? 'Desactivar' : 'Activar'}
        title={toggling?.isActive ? `¿Desactivar a ${toggling?.fullName}?` : `¿Activar a ${toggling?.fullName}?`}
        message={toggling?.isActive ? (
          <div className="space-y-3">
            <p>No podrá ingresar al panel y se cerrarán sus sesiones abiertas. Su historial se conserva y puedes activarla de nuevo cuando quieras.</p>
            {toggling.openLeads > 0 && (
              <p className="flex gap-2 rounded-xl border border-aviso/30 bg-aviso/10 px-3 py-2">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-aviso" />
                <span>Tiene {toggling.openLeads} solicitudes abiertas. <Link href={`/panel/solicitudes?assignedToId=${toggling.id}`} className="font-bold underline">Reasígnalas</Link> para que nadie quede sin respuesta.</span>
              </p>
            )}
          </div>
        ) : 'Podrá volver a ingresar con su contraseña actual.'}
      />
      <ConfirmDialog
        open={Boolean(resetting)} onClose={() => setResetting(null)} onConfirm={onReset} loading={reset.isPending} confirmLabel="Restablecer"
        title="¿Restablecer la contraseña?" message={resetting ? `Se generará una contraseña temporal nueva para ${resetting.fullName} y se cerrarán sus sesiones abiertas.` : ''}
      />
      <CredentialDialog credential={credential} onClose={() => setCredential(null)} />
    </div>
  );
}

function AccountForm({ account, onClose, onCreated, onSaved }: { account?: StaffAccount; onClose: () => void; onCreated?: (c: Credential) => void; onSaved?: () => void }) {
  const toast = useToast();
  const [role, setRole] = useState<StaffRoleName>(account?.role ?? 'ASESOR');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const update = useMutation({ mutationFn: (body: { fullName: string; role: StaffRoleName }) => api.patch<StaffAccount>(`admin/staff/${account?.id}`, body) });
  const create = useMutation({
    mutationFn: (body: { fullName: string; email: string; role: StaffRoleName }) =>
      api.post<{ user: StaffAccount; temporaryPassword: string; message: string }>('admin/staff', body),
  });
  const pending = update.isPending || create.isPending;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get('fullName') ?? '').trim();
    const email = String(form.get('email') ?? '').trim().toLowerCase();
    const found: Record<string, string> = {};
    if (fullName.length < 2) found.fullName = 'Escribe el nombre completo';
    if (!account && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = 'Escribe un correo válido';
    setErrors(found);
    if (Object.keys(found).length) return;

    try {
      if (account) {
        await update.mutateAsync({ fullName, role });
        toast.success(role !== account.role ? 'Cuenta actualizada. Se cerraron sus sesiones para aplicar el nuevo rol.' : 'Cuenta actualizada');
        onSaved?.();
      } else {
        const result = await create.mutateAsync({ fullName, email, role });
        onCreated?.({ title: 'Cuenta creada', email: result.user.email, password: result.temporaryPassword, message: result.message });
      }
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      else if (error instanceof ApiError && error.status === 409) setErrors({ email: error.message });
      else toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog open onClose={onClose} title={account ? `Editar cuenta` : 'Nueva cuenta'} description={account?.email}
      footer={<><Button variant="outline" onClick={onClose} disabled={pending}>Cancelar</Button><Button type="submit" form="account-form" loading={pending}>{account ? 'Guardar' : 'Crear cuenta'}</Button></>}>
      <form id="account-form" onSubmit={submit} noValidate className="space-y-4">
        <TextInput label="Nombre completo" name="fullName" defaultValue={account?.fullName} autoComplete="off" error={errors.fullName} />
        {!account && <TextInput label="Correo" name="email" type="email" autoComplete="off" placeholder="nombre@academianewton.pe" hint="Con este correo ingresará al panel." error={errors.email} />}
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Rol</legend>
          <div role="radiogroup" aria-label="Rol" className="grid gap-2 sm:grid-cols-2">
            {(['ASESOR', 'DOCENTE'] as const).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}
                className={`rounded-xl border p-3 text-left transition ${role === r ? 'border-marino bg-celeste/40 ring-2 ring-marino/20' : 'border-celeste hover:bg-fondo'}`}>
                <span className="block font-bold">{ROLE[r].label}</span>
                <span className="mt-0.5 block text-xs text-acero-oscuro">{ROLE[r].description}</span>
              </button>
            ))}
          </div>
          {errors.role && <p className="mt-1 text-xs font-semibold text-alerta">{errors.role}</p>}
        </fieldset>
        {!account && <p className="text-xs text-acero-oscuro">Se generará una contraseña temporal. La persona puede cambiarla en "Mi cuenta" al ingresar.</p>}
      </form>
    </Dialog>
  );
}

function CredentialDialog({ credential, onClose }: { credential: Credential | null; onClose: () => void }) {
  const toast = useToast();
  return (
    <Dialog open={Boolean(credential)} onClose={onClose} title={credential?.title ?? ''} footer={<Button onClick={onClose}>Listo, ya la anoté</Button>}>
      {credential && (
        <div className="space-y-4">
          <p className="flex gap-2 rounded-xl border border-aviso/30 bg-aviso/10 px-4 py-3 text-sm">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-aviso" />
            {credential.message}
          </p>
          <div className="rounded-xl border border-celeste p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Ingreso al panel</p>
            <p className="mt-1 break-all text-sm font-semibold">{credential.email}</p>
            <p className="mt-1 font-mono text-lg font-bold tracking-wider">{credential.password}</p>
          </div>
          <Button variant="outline" onClick={() => navigator.clipboard?.writeText(`Panel Academia Newton\nCorreo: ${credential.email}\nContraseña temporal: ${credential.password}`).then(() => toast.success('Copiado'))}>
            <Copy className="size-4" />Copiar datos de acceso
          </Button>
        </div>
      )}
    </Dialog>
  );
}
