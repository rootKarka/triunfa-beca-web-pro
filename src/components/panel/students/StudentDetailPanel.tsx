'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, Flame, Smartphone, TrendingDown, TrendingUp } from 'lucide-react';
import { api, errorMessage } from '@/lib/panel/client';
import { formatDateTime, formatDay } from '@/lib/panel/labels';
import { formatTime } from '@/lib/format';
import type { StudentDetail } from '@/lib/panel/types';
import { LineChart } from '../charts/Charts';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ErrorState, LoadingRows } from '../ui/States';
import { useToast } from '../ui/Toast';
import { usePanelUser } from '../PanelUser';

export function StudentDetailPanel({ id, onClose }: { id: string | null; onClose: () => void }) {
  const detail = useQuery({ queryKey: ['students', 'detail', id], queryFn: () => api.get<StudentDetail>(`admin/students/${id}`), enabled: Boolean(id) });
  const s = detail.data;
  return (
    <Dialog open={Boolean(id)} onClose={onClose} variant="side" title={s?.student.fullName ?? 'Alumno'}
      description={s?.student.enrollment ? `${s.student.enrollment.level.name} · ${s.student.enrollment.grade.name} · ciclo ${s.student.enrollment.period}` : undefined}>
      {s ? <Body s={s} /> : detail.isPending ? <LoadingRows rows={8} /> : <ErrorState error={detail.error} onRetry={() => detail.refetch()} />}
    </Dialog>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: ReactNode }) {
  return (
    <div className="rounded-xl border border-celeste p-3">
      <p className="text-xs text-acero-oscuro">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      {note && <div className="mt-0.5 text-xs text-acero-oscuro">{note}</div>}
    </div>
  );
}

function Body({ s }: { s: StudentDetail }) {
  const toast = useToast();
  const { role } = usePanelUser();
  const canMark = role === 'ADMIN' || role === 'DOCENTE'; // mismos roles que /attendance en la API
  const client = useQueryClient();
  const mark = useMutation({
    mutationFn: () => api.post<{ status: 'REGISTRADA' | 'YA_REGISTRADA' }>('attendance/manual', { studentId: s.student.id }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['students'] });
      client.invalidateQueries({ queryKey: ['attendance'] }); // la lista del módulo Asistencia
    },
  });

  async function onMark() {
    try {
      const result = await mark.mutateAsync();
      toast.success(result.status === 'YA_REGISTRADA' ? 'Ya tenía su asistencia de hoy' : 'Asistencia de hoy registrada');
    } catch (error) { toast.error(errorMessage(error)); }
  }

  const { attendance, exams } = s;
  const e = s.student.enrollment;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Asistencia" value={attendance.rate === null ? '—' : `${attendance.rate}%`} note={`${attendance.attendedDays} de ${attendance.expectedDays} días${attendance.lateDays ? ` · ${attendance.lateDays} ${attendance.lateDays === 1 ? 'tardanza' : 'tardanzas'}` : ''}`} />
        <Stat label="Racha" value={String(attendance.streak)} note={<span className="inline-flex items-center gap-1"><Flame className="size-3 text-aviso" />días seguidos</span>} />
        <Stat
          label="Último simulacro"
          value={exams.latest ? String(exams.latest.score) : '—'}
          note={exams.change !== null ? (
            <span className={`inline-flex items-center gap-1 font-bold ${exams.change >= 0 ? 'text-exito' : 'text-alerta'}`}>
              {exams.change >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{exams.change > 0 ? '+' : ''}{exams.change} vs. anterior
            </span>
          ) : exams.latest ? `de ${exams.latest.maxScore}` : undefined}
        />
      </div>

      {canMark && e?.status === 'ACTIVA' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-celeste bg-fondo px-4 py-3">
          <p className="text-sm">{attendance.markedToday ? 'Ya registró su asistencia hoy.' : 'Aún no registra asistencia hoy.'}</p>
          {!attendance.markedToday && <Button size="sm" variant="outline" onClick={onMark} loading={mark.isPending}><CalendarCheck className="size-4" />Marcar presente</Button>}
        </div>
      )}

      {exams.history.length > 1 && (
        <section>
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Evolución en simulacros</h3>
          <LineChart caption="Puntaje en cada simulacro" unit="Puntos" height={200} every={1}
            data={exams.history.map((h, i) => ({ label: `S${i + 1}`, detail: `${h.name} · ${formatDay(h.date)}`, value: h.score }))} />
        </section>
      )}

      {(s.weakCourses.length > 0 || s.strongCourses.length > 0) && (
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-celeste p-4">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">A reforzar</h3>
            <ul className="space-y-1.5 text-sm">{s.weakCourses.map((c) => <li key={c.course} className="flex justify-between gap-2"><span>{c.course}</span><span className="font-bold text-alerta">{c.percentage}%</span></li>)}</ul>
          </div>
          <div className="rounded-xl border border-celeste p-4">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Fortalezas</h3>
            <ul className="space-y-1.5 text-sm">{s.strongCourses.map((c) => <li key={c.course} className="flex justify-between gap-2"><span>{c.course}</span><span className="font-bold text-exito">{c.percentage}%</span></li>)}</ul>
          </div>
          <p className="text-xs text-acero-oscuro sm:col-span-2">Promedio de aciertos en los últimos 3 simulacros. El tutor IA de la app usa estos cursos para proponer práctica.</p>
        </section>
      )}

      {exams.history.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Simulacros</h3>
          <ul className="divide-y divide-celeste rounded-xl border border-celeste">
            {[...exams.history].reverse().map((h) => (
              <li key={h.examId}>
                <Link href={`/panel/simulacros?id=${h.examId}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-fondo">
                  <span className="min-w-0"><span className="block truncate font-semibold">{h.name}</span><span className="text-xs text-acero-oscuro">{formatDay(h.date)}</span></span>
                  <span className="shrink-0 text-right"><span className="font-bold">{h.score}</span><span className="text-acero-oscuro">/{h.maxScore}</span>{h.rank && <span className="block text-xs text-acero-oscuro">puesto {h.rank}</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Datos</h3>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-acero-oscuro">DNI</dt><dd className="font-semibold">{s.contact.dni}</dd></div>
          <div><dt className="text-xs text-acero-oscuro">Nacimiento</dt><dd className="font-semibold">{formatDay(s.contact.birthDate)}</dd></div>
          <div><dt className="text-xs text-acero-oscuro">Celular</dt><dd className="font-semibold">{s.contact.phone}</dd></div>
          <div><dt className="text-xs text-acero-oscuro">Correo</dt><dd className="break-all font-semibold">{s.contact.email}</dd></div>
          {e && <div className="col-span-2"><dt className="text-xs text-acero-oscuro">Turno</dt><dd className="font-semibold">{e.shift.name} ({formatTime(e.shift.startTime)} – {formatTime(e.shift.endTime)}) · {e.service.name}</dd></div>}
        </dl>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-acero-oscuro">Apoderados</h3>
        {s.guardians.length ? (
          <ul className="space-y-2">
            {s.guardians.map((g) => (
              <li key={g.id} className="rounded-xl border border-celeste p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-bold">{g.fullName}</span><Badge tone="neutro">{g.relationship}</Badge></div>
                <p className="mt-1 text-acero-oscuro">{g.phone}{g.email ? ` · ${g.email}` : ''}</p>
                <p className="mt-1 text-xs">{g.hasAppAccess ? <span className="font-bold text-exito">Usa la app</span> : <span className="text-acero-oscuro">Sin acceso a la app</span>}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-acero-oscuro">Sin apoderados registrados.</p>}
      </section>

      <p className="flex items-center gap-2 text-xs text-acero-oscuro">
        <Smartphone className="size-3.5" />
        {s.appAccess ? <>App: {s.appAccess.email} · {s.appAccess.lastLoginAt ? `último ingreso ${formatDateTime(s.appAccess.lastLoginAt)}` : 'aún no ingresa'}</> : 'El alumno aún no tiene usuario de la app.'}
      </p>
    </div>
  );
}
