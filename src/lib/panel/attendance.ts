'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { AttendanceRoll, RollStatus } from './types';

export type RollQuery = { date?: string; levelId?: string; gradeId?: string; shiftId?: string };

export const attendanceKeys = {
  all: ['attendance'] as const,
  roll: (q: RollQuery) => ['attendance', 'roll', q] as const,
};

export const useRoll = (query: RollQuery) =>
  useQuery({
    queryKey: attendanceKeys.roll(query),
    queryFn: () => api.get<AttendanceRoll>('admin/attendance/roll', query),
    placeholderData: (prev) => prev,
  });

export type RollChange = { studentId: string; status: RollStatus };

export function useSaveRoll() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { date: string; changes: RollChange[] }) =>
      api.put<{ date: string; created: number; updated: number; removed: number; saved: number }>('admin/attendance/roll', body),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: attendanceKeys.all });
      client.invalidateQueries({ queryKey: ['students'] }); // el % de asistencia de la lista y la ficha
    },
  });
}

// Días de clase: lunes a viernes. Para moverse con ◀ ▶ saltando el fin de semana.
export function shiftWeekday(iso: string, direction: 1 | -1) {
  const date = new Date(`${iso}T00:00:00Z`);
  do date.setUTCDate(date.getUTCDate() + direction);
  while ([0, 6].includes(date.getUTCDay()));
  return date.toISOString().slice(0, 10);
}

// "2026-12-03" → "jueves 3 de diciembre"
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
