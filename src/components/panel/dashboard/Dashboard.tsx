'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, ClipboardList, FileText, GraduationCap, Sparkles, Target, type LucideIcon } from 'lucide-react';
import { api } from '@/lib/panel/client';
import { AI_FEATURE, LEAD_SOURCE, LEAD_STATUS, timeAgo } from '@/lib/panel/labels';
import type { DashboardData } from '@/lib/panel/types';
import { initials } from '@/lib/format';
import { BarList, ColumnChart, LineChart } from '../charts/Charts';
import { Card, ErrorState, Skeleton } from '../ui/States';
import { Badge } from '../ui/Badge';

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: 'numeric', hour12: false }).format(new Date()));
  return hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}

const today = () =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

function Metric({ label, value, note, icon: Icon, trend, href, highlighted }: {
  label: string; value: string; note: string; icon: LucideIcon; trend?: 'up' | 'down'; href?: string; highlighted?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-acero-oscuro">{label}</p>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-celeste text-marino"><Icon aria-hidden="true" className="size-[18px]" /></span>
      </div>
      <p className="mt-4 font-display text-3xl font-bold leading-none">{value}</p>
      <p className={`mt-2 inline-flex items-center gap-1 text-xs font-bold ${trend === 'up' ? 'text-exito' : trend === 'down' ? 'text-alerta' : 'text-acero-oscuro'}`}>
        {trend === 'up' && <ArrowUpRight aria-hidden="true" className="size-3.5" />}
        {trend === 'down' && <ArrowDownRight aria-hidden="true" className="size-3.5" />}
        {note}
      </p>
    </>
  );
  const className = `panel-card block p-5 ${highlighted ? 'border-acero/40 bg-celeste/30' : ''} ${href ? 'transition hover:-translate-y-0.5 hover:border-acero/50' : ''}`;
  return href ? <Link href={href} className={className}>{body}</Link> : <section className={className}>{body}</section>;
}

function weeklyNote(change: number | null, lastWeek: number) {
  if (change === null) return lastWeek === 0 ? 'Sin datos de la semana anterior' : '';
  if (change === 0) return 'Igual que la semana anterior';
  return `${change > 0 ? '+' : ''}${change}% vs. semana anterior`;
}

const shortDay = (iso: string) => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${iso}T12:00:00Z`));
const longDay = (iso: string) => new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00Z`));

export function Dashboard({ firstName }: { firstName: string }) {
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<DashboardData>('admin/dashboard') });

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-acero-oscuro first-letter:uppercase">{today()}</p>
          <h1 className="font-display text-3xl font-bold">{greeting()}, {firstName}</h1>
          <p className="mt-1 text-sm text-acero-oscuro">Este es el resumen de actividad de Academia Newton.</p>
        </div>
        <Link href="/panel/solicitudes" className="text-sm font-bold text-marino hover:underline">Ver todas las solicitudes →</Link>
      </div>

      {!data ? (
        isPending ? <DashboardSkeleton /> : <div className="panel-card"><ErrorState error={error} onRetry={() => refetch()} /></div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              highlighted icon={ClipboardList} label="Solicitudes esta semana" value={String(data.summary.leadsThisWeek)}
              note={weeklyNote(data.summary.weeklyChange, data.summary.leadsLastWeek)}
              trend={data.summary.weeklyChange ? (data.summary.weeklyChange > 0 ? 'up' : 'down') : undefined}
              href="/panel/solicitudes"
            />
            <Metric icon={Target} label="Tasa de conversión" value={`${data.summary.conversionRate}%`} note="Solicitudes que terminaron en matrícula (90 días)" href="/panel/solicitudes?status=MATRICULADO" />
            <Metric icon={FileText} label="Pre-matrículas pendientes" value={String(data.summary.pendingPreEnrollments)} note={data.summary.pendingPreEnrollments ? 'Requieren revisión' : 'Todo al día'} href="/panel/pre-matriculas" />
            <Metric icon={GraduationCap} label="Alumnos activos" value={String(data.summary.activeStudents)} note="Con matrícula vigente" href="/panel/alumnos" />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <Card title="Solicitudes por día" caption="Últimos 30 días (hora de Perú)">
              <div className="p-5 pt-3 sm:px-6">
                <LineChart
                  caption="Solicitudes recibidas por día en los últimos 30 días" unit="Solicitudes"
                  data={data.leadsByDay.map((d) => ({ label: shortDay(d.date), detail: longDay(d.date), value: d.count }))}
                />
              </div>
            </Card>
            <Card title="Solicitudes por nivel" caption="Últimos 90 días">
              <div className="p-5 pt-3 sm:px-6">
                <ColumnChart caption="Solicitudes por nivel en los últimos 90 días" unit="Solicitudes" data={data.leadsByLevel.map((l) => ({ label: l.level, value: l.count }))} />
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[0.9fr_0.9fr_1.2fr]">
            <Card title="¿Por dónde llegan?" caption="Canal de las solicitudes · 90 días">
              <div className="p-5 sm:px-6">
                <BarList caption="Solicitudes por canal" data={data.leadsBySource.map((s) => ({ label: s.label, value: s.count }))} />
              </div>
            </Card>
            <Card title="Embudo de captación" caption="Dónde está cada solicitud hoy">
              <div className="p-5 sm:px-6">
                <BarList caption="Solicitudes por estado" data={data.funnel.map((f) => ({ label: LEAD_STATUS[f.status].label, value: f.count }))} />
              </div>
            </Card>
            <Card
              title="Prioridad alta" caption="La IA sugiere contactar primero a estas familias"
              actions={<Badge tone={data.highPriority.length ? 'alerta' : 'exito'}>{data.highPriority.length ? `${data.highPriority.length} por atender` : 'Al día'}</Badge>}
              className="lg:col-span-2 xl:col-span-1"
            >
              <div className="px-5 pb-5 sm:px-6">
                {data.highPriority.length ? (
                  <ul className="divide-y divide-celeste">
                    {data.highPriority.map((lead) => (
                      <li key={lead.id}>
                        <Link href={`/panel/solicitudes?lead=${lead.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-fondo">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-celeste font-display text-sm font-bold">{initials(lead.fullName)}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold">{lead.fullName}</span>
                            <span className="block truncate text-xs text-acero-oscuro">
                              {[lead.level, LEAD_SOURCE[lead.source], timeAgo(lead.createdAt)].filter(Boolean).join(' · ')}
                            </span>
                          </span>
                          <span className="text-xs font-bold text-marino">Ver</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-sm text-acero-oscuro">No hay solicitudes urgentes sin contactar.</p>
                )}
              </div>
            </Card>
          </div>

          <section className="panel-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-dorado/25 text-noche"><Sparkles aria-hidden="true" className="size-[18px]" /></span>
              <div>
                <p className="font-display font-bold">Inteligencia artificial este mes</p>
                <p className="text-xs text-acero-oscuro">{data.aiUsageThisMonth.requests} consultas · {data.aiUsageThisMonth.tokens.toLocaleString('es-PE')} tokens</p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2">
              {data.aiUsageThisMonth.byFeature.map((f) => (
                <li key={f.feature}><Badge tone="neutro">{AI_FEATURE[f.feature] ?? f.feature}: {f.requests}</Badge></li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Cargando el resumen" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[134px] rounded-2xl" />)}</div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]"><Skeleton className="h-[310px] rounded-2xl" /><Skeleton className="h-[310px] rounded-2xl" /></div>
      <p className="text-center text-xs text-acero-oscuro">Si el servidor estaba en reposo, la primera carga puede tardar hasta un minuto.</p>
    </div>
  );
}
