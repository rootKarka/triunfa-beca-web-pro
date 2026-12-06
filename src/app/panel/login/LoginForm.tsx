'use client';
import { useActionState, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { loginAction, type LoginState } from '@/lib/panel/auth-actions';

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-bold">Correo electrónico</label>
        <div className="relative">
          <Mail aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
          <input
            id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email}
            placeholder="nombre@academianewton.pe"
            className="panel-input h-12 pl-10"
          />
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-bold">Contraseña</label>
        <div className="relative">
          <LockKeyhole aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-acero" />
          <input
            id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required
            placeholder="Tu contraseña" className="panel-input h-12 pl-10 pr-12"
          />
          <button
            type="button" onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-acero-oscuro hover:bg-fondo"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg border border-alerta/20 bg-alerta/10 px-3 py-2 text-sm text-alerta">{state.error}</p>
      )}
      <button type="submit" disabled={pending} className="panel-btn panel-btn-primary h-12 w-full text-base">
        {pending ? <><LoaderCircle className="size-4 animate-spin" /> Ingresando…</> : <>Ingresar <ArrowRight className="size-4" /></>}
      </button>
      {pending && <p className="text-center text-xs text-acero-oscuro">Si el servidor estaba en reposo puede tardar unos segundos.</p>}
    </form>
  );
}
