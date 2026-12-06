import type { Metadata } from 'next';
import { BrandMark } from '@/components/panel/BrandMark';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Ingresar' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-noche to-marino px-14 py-12 text-celeste lg:flex">
        <div aria-hidden="true" className="panel-grid absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="absolute -right-16 top-[18%] size-64 rotate-45 border border-acero/30" />
        <div aria-hidden="true" className="absolute bottom-[14%] right-[22%] size-28 rotate-12 border border-acero/25" />
        <div className="relative"><BrandMark light /></div>
        <div className="relative max-w-xl">
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-gris-azul">Academia preuniversitaria · Atalaya</p>
          <h1 className="font-display text-5xl font-bold leading-[1.08] xl:text-6xl">Cada solicitud es una familia que confía en nosotros</h1>
          <p className="mt-5 max-w-md text-base leading-7 text-celeste/80">
            Solicitudes, matrículas, simulacros y la web de la academia, en un solo lugar.
          </p>
        </div>
        <p className="relative text-xs text-gris-azul">© {new Date().getFullYear()} Academia Newton · Atalaya, Ucayali</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden"><BrandMark /></div>
          <p className="mb-2 text-sm font-bold text-acero-oscuro">Panel administrativo</p>
          <h2 className="font-display text-3xl font-bold">Te damos la bienvenida</h2>
          <p className="mt-2 text-sm leading-6 text-acero-oscuro">Ingresa con la cuenta que te dio la academia.</p>
          <LoginForm next={next} />
          <p className="mt-8 border-t border-celeste pt-5 text-center text-xs text-acero-oscuro">
            Acceso solo para el equipo de Academia Newton. Alumnos y apoderados ingresan desde la app.
          </p>
        </div>
      </section>
    </main>
  );
}
