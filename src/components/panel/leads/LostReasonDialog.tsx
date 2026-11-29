'use client';
import { useState } from 'react';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/Field';

const QUICK = ['No respondió después de varios intentos', 'Eligió otra academia', 'El horario no le acomoda', 'Por el costo', 'Ya no está interesado'];

// La API exige un motivo para marcar una solicitud como perdida (sirve para mejorar la captación).
export function LostReasonDialog({ open, name, loading, onClose, onConfirm }: { open: boolean; name?: string; loading: boolean; onClose: () => void; onConfirm: (note: string) => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const close = () => { setNote(''); setError(''); onClose(); };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="¿Por qué se perdió?"
      description={name ? `Solicitud de ${name}` : undefined}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={loading}>Cancelar</Button>
          <Button
            variant="danger" loading={loading}
            onClick={() => (note.trim().length < 3 ? setError('Escribe el motivo') : onConfirm(note.trim()))}
          >
            Marcar como perdida
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => { setNote(q); setError(''); }} className="rounded-full border border-gris-azul/40 px-3 py-1 text-xs font-semibold hover:bg-fondo">{q}</button>
        ))}
      </div>
      <TextArea label="Motivo" value={note} maxLength={500} onChange={(e) => { setNote(e.target.value); setError(''); }} error={error} rows={3} />
    </Dialog>
  );
}
