'use client';
// Gráficos SVG livianos (sin librerías): línea con cursor, columnas y barras horizontales.
// Una sola serie por gráfico → un solo tono de la marca; textos en colores de texto, no del dato.
// Cada gráfico incluye una tabla oculta para lectores de pantalla.
import { useState } from 'react';
import { niceTicks, useWidth } from './useWidth';

export type Point = { label: string; value: number; detail?: string };

const PAD = { top: 12, right: 12, bottom: 28, left: 34 };

function SrTable({ caption, data, unit }: { caption: string; data: Point[]; unit: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Dato</th><th scope="col">{unit}</th></tr></thead>
      <tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.detail ?? d.label}</th><td>{d.value}</td></tr>)}</tbody>
    </table>
  );
}

function Tooltip({ x, y, title, value, width }: { x: number; y: number; title: string; value: string; width: number }) {
  const left = Math.min(Math.max(x, 70), width - 70);
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-celeste bg-white px-3 py-2 text-xs shadow-lg"
      style={{ left, top: y - 10 }}
    >
      <p className="font-semibold text-acero-oscuro">{title}</p>
      <p className="font-display text-sm font-bold text-noche">{value}</p>
    </div>
  );
}

function YGrid({ ticks, scale, width }: { ticks: number[]; scale: (v: number) => number; width: number }) {
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={width - PAD.right} y1={scale(t)} y2={scale(t)} stroke="#c1e8ff" strokeDasharray={t === 0 ? undefined : '3 4'} />
          <text x={PAD.left - 8} y={scale(t)} dy="0.32em" textAnchor="end" className="fill-acero-oscuro text-[11px]">{t}</text>
        </g>
      ))}
    </g>
  );
}

export function LineChart({ data, height = 240, caption, unit = 'Cantidad', every = 5 }: { data: Point[]; height?: number; caption: string; unit?: string; every?: number }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 1));
  const top = ticks[ticks.length - 1];
  const innerW = width - PAD.left - PAD.right;
  const x = (i: number) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + (1 - v / top) * (height - PAD.top - PAD.bottom);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${path} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;

  const onMove = (clientX: number, rect: DOMRect) => {
    const i = Math.round(((clientX - rect.left - PAD.left) / innerW) * (data.length - 1));
    setHover(Math.min(Math.max(i, 0), data.length - 1));
  };

  return (
    <div ref={ref} className="relative w-full">
      <svg
        width={width} height={height} role="img" aria-label={caption}
        onPointerMove={(e) => onMove(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setHover(null)}
        className="touch-pan-y"
      >
        <defs>
          <linearGradient id="line-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#5483b3" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#5483b3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <YGrid ticks={ticks} scale={y} width={width} />
        {data.map((d, i) => (i % every === 0 || i === data.length - 1) && (
          <text key={d.label} x={x(i)} y={height - 8} textAnchor={i === 0 && data.length > 1 ? 'start' : i === data.length - 1 && data.length > 1 ? 'end' : 'middle'} className="fill-acero-oscuro text-[11px]">{d.label}</text>
        ))}
        <path d={area} fill="url(#line-fill)" />
        <path d={path} fill="none" stroke="#052659" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} stroke="#7da0ca" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r={5} fill="#052659" stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hover !== null && (
        <Tooltip x={x(hover)} y={y(data[hover].value)} width={width} title={data[hover].detail ?? data[hover].label} value={`${data[hover].value} ${unit.toLowerCase()}`} />
      )}
      <SrTable caption={caption} data={data} unit={unit} />
    </div>
  );
}

export function ColumnChart({ data, height = 240, caption, unit = 'Cantidad' }: { data: Point[]; height?: number; caption: string; unit?: string }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 1));
  const top = ticks[ticks.length - 1];
  const innerW = width - PAD.left - PAD.right;
  const band = innerW / Math.max(data.length, 1);
  const barW = Math.min(44, band * 0.6);
  const y = (v: number) => PAD.top + (1 - v / top) * (height - PAD.top - PAD.bottom);
  const r = 4;

  return (
    <div ref={ref} className="relative w-full">
      <svg width={width} height={height} role="img" aria-label={caption} onPointerLeave={() => setHover(null)}>
        <YGrid ticks={ticks} scale={y} width={width} />
        {data.map((d, i) => {
          const cx = PAD.left + band * i + band / 2;
          const x0 = cx - barW / 2;
          const yTop = y(d.value);
          const h = y(0) - yTop;
          const rr = Math.min(r, h);
          // Columna con la punta redondeada y la base recta sobre el eje.
          const shape = h > 0
            ? `M${x0},${y(0)} V${yTop + rr} Q${x0},${yTop} ${x0 + rr},${yTop} H${x0 + barW - rr} Q${x0 + barW},${yTop} ${x0 + barW},${yTop + rr} V${y(0)} Z`
            : '';
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)}>
              {/* Zona sensible más grande que la barra */}
              <rect x={cx - band / 2} y={PAD.top} width={band} height={y(0) - PAD.top} fill="transparent" />
              {shape && <path d={shape} fill={hover === i ? '#052659' : '#5483b3'} />}
              <text x={cx} y={height - 8} textAnchor="middle" className="fill-acero-oscuro text-[11px]">
                {d.label.length > 17 ? `${d.label.slice(0, 16)}…` : d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <Tooltip x={PAD.left + band * hover + band / 2} y={y(data[hover].value)} width={width} title={data[hover].detail ?? data[hover].label} value={`${data[hover].value} ${unit.toLowerCase()}`} />
      )}
      <SrTable caption={caption} data={data} unit={unit} />
    </div>
  );
}

// Barras horizontales en HTML: ideales para pocas categorías con nombres largos.
export function BarList({ data, caption, total }: { data: Point[]; caption: string; total?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const sum = total ?? data.reduce((s, d) => s + d.value, 0);
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <ul className="space-y-3.5">
        {data.map((d) => (
          <li key={d.label} title={`${d.label}: ${d.value}`}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-noche">{d.label}</span>
              <span className="shrink-0 font-bold text-noche">
                {d.value}
                {sum > 0 && <span className="ml-1.5 text-xs font-semibold text-acero-oscuro">{Math.round((d.value / sum) * 100)}%</span>}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-fondo">
              <div className="h-full rounded-full bg-acero" style={{ width: `${(d.value / max) * 100}%`, minWidth: d.value ? 6 : 0 }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}
