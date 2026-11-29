'use client';
// Datos de contacto y redes. Un campo vacío borra el dato de la web.
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, errorMessage } from '@/lib/panel/client';
import { Button } from '../ui/Button';
import { TextInput } from '../ui/Field';
import { ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';

const FIELDS: { name: string; label: string; hint?: string; placeholder?: string; type?: string; group: 'contacto' | 'redes' }[] = [
  { name: 'phone', label: 'Teléfono', placeholder: '947 377 284', group: 'contacto' },
  { name: 'whatsapp', label: 'WhatsApp', hint: 'Solo números, con el código de Perú (51) adelante.', placeholder: '51947377284', group: 'contacto' },
  { name: 'email', label: 'Correo', type: 'email', placeholder: 'triunfabeca@gmail.com', group: 'contacto' },
  { name: 'address', label: 'Dirección', placeholder: 'Calle Nicolás Vela', group: 'contacto' },
  { name: 'addressReference', label: 'Referencia', placeholder: 'Por el Parque de Pascual Alegre', group: 'contacto' },
  { name: 'city', label: 'Ciudad', placeholder: 'Atalaya, Ucayali', group: 'contacto' },
  { name: 'slogan', label: 'Frase del pie de página', group: 'contacto' },
  { name: 'mapsUrl', label: 'Link de Google Maps', hint: 'Opcional: si lo dejas vacío, se busca la dirección.', placeholder: 'https://maps.app.goo.gl/...', group: 'redes' },
  { name: 'facebookUrl', label: 'Facebook', placeholder: 'https://facebook.com/...', group: 'redes' },
  { name: 'instagramUrl', label: 'Instagram', placeholder: 'https://instagram.com/...', group: 'redes' },
  { name: 'tiktokUrl', label: 'TikTok', placeholder: 'https://tiktok.com/@...', group: 'redes' },
];

export function SettingsForm() {
  const client = useQueryClient();
  const toast = useToast();
  const settings = useQuery({ queryKey: ['cms', 'settings'], queryFn: () => api.get<Record<string, string>>('admin/cms/settings') });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (body: Record<string, string>) => api.put<Record<string, string>>('admin/cms/settings', body),
    onSuccess: (data) => client.setQueryData(['cms', 'settings'], data),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(FIELDS.map((f) => [f.name, String(form.get(f.name) ?? '').trim()]));
    if (body.whatsapp) body.whatsapp = body.whatsapp.replace(/\D/g, '');
    try {
      await save.mutateAsync(body);
      setErrors({});
      toast.success('Datos guardados. Se publican en la web en unos segundos.');
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      else toast.error(errorMessage(error));
    }
  }

  if (!settings.data) return settings.isPending ? <div className="panel-card"><LoadingRows /></div> : <div className="panel-card"><ErrorState error={settings.error} onRetry={() => settings.refetch()} /></div>;

  const data = settings.data;
  const group = (g: 'contacto' | 'redes') =>
    FIELDS.filter((f) => f.group === g).map((f) => (
      <TextInput key={f.name} name={f.name} label={f.label} type={f.type ?? 'text'} hint={f.hint} placeholder={f.placeholder} defaultValue={data[f.name] ?? ''} error={errors[f.name]} />
    ));

  return (
    <form onSubmit={submit} noValidate className="panel-card space-y-6 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-bold">Datos de contacto</h2>
        <p className="text-xs text-acero-oscuro">Aparecen en la web, en el pie de página, en el botón de WhatsApp y los usa el asistente de IA.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{group('contacto')}</div>
      <h3 className="border-t border-celeste pt-5 font-display font-bold">Mapa y redes sociales</h3>
      <div className="grid gap-4 sm:grid-cols-2">{group('redes')}</div>
      <div className="flex justify-end border-t border-celeste pt-4"><Button type="submit" loading={save.isPending}>Guardar y publicar</Button></div>
    </form>
  );
}
