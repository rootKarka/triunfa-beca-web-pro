'use client';
import { useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/panel/client';
import { Button } from '../ui/Button';
import { TextInput } from '../ui/Field';
import { useToast } from '../ui/Toast';

type Errors = Partial<Record<'currentPassword' | 'newPassword' | 'confirm', string>>;

// Mismas reglas que la API (8–72 caracteres, una letra y un número), para avisar antes de enviar.
function validate(current: string, next: string, confirm: string): Errors {
  const errors: Errors = {};
  if (!current) errors.currentPassword = 'Escribe tu contraseña actual';
  if (next.length < 8) errors.newPassword = 'Mínimo 8 caracteres';
  else if (next.length > 72) errors.newPassword = 'Máximo 72 caracteres';
  else if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(next) || !/\d/.test(next)) errors.newPassword = 'Usa al menos una letra y un número';
  else if (next === current) errors.newPassword = 'Debe ser distinta a la actual';
  if (confirm !== next) errors.confirm = 'Las contraseñas no coinciden';
  return errors;
}

export function ChangePasswordForm() {
  const toast = useToast();
  const [errors, setErrors] = useState<Errors>({});
  // Resultado visible dentro de la tarjeta (el aviso flotante dura pocos segundos y es fácil no verlo).
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const mutation = useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) => api.post<{ message: string }>('auth/change-password', body),
  });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = String(data.get('currentPassword') ?? '');
    const next = String(data.get('newPassword') ?? '');
    const found = validate(current, next, String(data.get('confirm') ?? ''));
    setErrors(found);
    setStatus(null);
    if (Object.keys(found).length) return;
    try {
      const result = await mutation.mutateAsync({ currentPassword: current, newPassword: next });
      form.reset();
      const text = result?.message ?? 'Contraseña actualizada.';
      setStatus({ ok: true, text });
      toast.success(text);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setErrors({ currentPassword: error.message });
      else if (error instanceof ApiError && error.fieldErrors.newPassword) setErrors({ newPassword: error.fieldErrors.newPassword });
      else {
        const text = error instanceof ApiError ? error.message : 'No se pudo cambiar la contraseña';
        setStatus({ ok: false, text });
        toast.error(text);
      }
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="panel-card space-y-5 p-6">
      <div>
        <h2 className="font-display text-lg font-bold">Cambiar contraseña</h2>
        <p className="mt-1 text-sm text-acero-oscuro">Por seguridad, se cerrarán tus sesiones en otros dispositivos.</p>
      </div>
      {status && (
        <div role={status.ok ? 'status' : 'alert'} className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${status.ok ? 'border-exito/30 bg-exito/10 text-exito' : 'border-alerta/30 bg-alerta/10 text-alerta'}`}>
          {status.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          <span>{status.text}</span>
        </div>
      )}
      <TextInput label="Contraseña actual" name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} />
      <TextInput label="Nueva contraseña" name="newPassword" type="password" autoComplete="new-password" hint="Entre 8 y 72 caracteres, con al menos una letra y un número." error={errors.newPassword} />
      <TextInput label="Repite la nueva contraseña" name="confirm" type="password" autoComplete="new-password" error={errors.confirm} />
      <div className="flex justify-end"><Button type="submit" loading={mutation.isPending}>Guardar contraseña</Button></div>
    </form>
  );
}
