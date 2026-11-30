'use client';
// Registrar una solicitud que llegó en persona o por WhatsApp (la persona dio su consentimiento ahí).
import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { leadSchema } from '@/lib/schemas';
import { useCreateLead, type NewLead } from '@/lib/panel/leads';
import { ApiError, errorMessage } from '@/lib/panel/client';
import { useCatalog } from '../CatalogProvider';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { SelectInput, TextArea, TextInput } from '../ui/Field';
import { useToast } from '../ui/Toast';

const schema = leadSchema.omit({ consent: true }).extend({ source: z.enum(['PRESENCIAL', 'WHATSAPP']) });

export function NewLeadDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { levels, services } = useCatalog();
  const create = useCreateLead();
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const close = () => { setErrors({}); onClose(); };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    try {
      const lead = await create.mutateAsync(parsed.data as NewLead);
      toast.success('Solicitud registrada. La IA la está analizando.');
      onCreated(lead.id);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setErrors(error.fieldErrors);
      else toast.error(errorMessage(error));
    }
  }

  return (
    <Dialog open={open} onClose={close} title="Registrar solicitud" description="Para familias que llegaron a la academia o escribieron por WhatsApp." size="lg">
      {open && (
        <form id="new-lead" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Nombre completo" name="fullName" autoComplete="off" error={errors.fullName} className="sm:col-span-2" />
          <TextInput label="Celular" name="phone" inputMode="numeric" maxLength={9} placeholder="9XXXXXXXX" error={errors.phone}
            onChange={(e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 9); }} />
          <SelectInput label="¿Cómo llegó?" name="source" defaultValue="PRESENCIAL" error={errors.source}
            options={[{ value: 'PRESENCIAL', label: 'Presencial' }, { value: 'WHATSAPP', label: 'WhatsApp' }]} />
          <TextInput label="DNI (opcional)" name="dni" inputMode="numeric" maxLength={8} error={errors.dni}
            onChange={(e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); }} />
          <TextInput label="Correo (opcional)" name="email" type="email" error={errors.email} />
          <SelectInput label="Nivel de interés" name="levelId" placeholder="Sin definir" options={levels.map((l) => ({ value: l.id, label: l.name }))} error={errors.levelId} />
          <SelectInput label="Servicio" name="serviceId" placeholder="Sin definir" options={services.map((s) => ({ value: s.id, label: s.name }))} error={errors.serviceId} />
          <TextArea label="¿Qué consultó? (opcional)" name="message" maxLength={1000} rows={3} error={errors.message} className="sm:col-span-2" hint="Ayuda a la IA a sugerir la prioridad y el siguiente paso." />
          <div className="flex justify-end gap-2 border-t border-celeste pt-4 sm:col-span-2">
            <Button variant="outline" onClick={close} disabled={create.isPending}>Cancelar</Button>
            <Button type="submit" loading={create.isPending}>Registrar</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
