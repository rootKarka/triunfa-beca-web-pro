'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { CourseScore, ExamDetail, ExamListItem } from './types';

export const examKeys = {
  all: ['exams'] as const,
  list: (levelId: string) => ['exams', 'list', levelId] as const,
  detail: (id: string) => ['exams', 'detail', id] as const,
};

export const useExams = (levelId: string) =>
  useQuery({ queryKey: examKeys.list(levelId), queryFn: () => api.get<ExamListItem[]>('admin/exams', { levelId: levelId || undefined }) });

export const useExam = (id: string | null) =>
  useQuery({ queryKey: examKeys.detail(id ?? ''), queryFn: () => api.get<ExamDetail>(`admin/exams/${id}`), enabled: Boolean(id) });

export type ExamInput = { name: string; date: string; levelId: string; maxScore: number };

function useRefresh() {
  const client = useQueryClient();
  return (detail?: ExamDetail) => {
    if (detail) client.setQueryData(examKeys.detail(detail.id), detail);
    client.invalidateQueries({ queryKey: examKeys.all });
    client.invalidateQueries({ queryKey: ['students'] }); // la ficha y la lista muestran el último simulacro
  };
}

export function useSaveExam() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: ExamInput & { id?: string }) =>
      id ? api.patch<ExamDetail>(`admin/exams/${id}`, body) : api.post<ExamDetail>('admin/exams', body),
    onSuccess: (detail) => refresh(detail),
  });
}

export function useDeleteExam() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: (id: string) => api.del(`admin/exams/${id}`), onSuccess: () => refresh() });
}

export function useSaveResult(examId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: { studentId: string; courses: CourseScore[] }) =>
      api.put<{ saved: ExamDetail['ranking'][number]; exam: ExamDetail }>(`admin/exams/${examId}/results`, body),
    onSuccess: (result) => refresh(result.exam),
  });
}

export function useRemoveResult(examId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (studentId: string) => api.del<ExamDetail>(`admin/exams/${examId}/results/${studentId}`),
    onSuccess: (detail) => refresh(detail ?? undefined),
  });
}

// Misma fórmula que la API (exams.service.js → computeTotal): aciertos / preguntas × puntaje máximo.
export function previewScore(courses: { correct: number; total: number }[], maxScore: number) {
  const correct = courses.reduce((sum, c) => sum + (Number.isFinite(c.correct) ? c.correct : 0), 0);
  const total = courses.reduce((sum, c) => sum + (Number.isFinite(c.total) ? c.total : 0), 0);
  return total ? Math.round((correct / total) * maxScore * 100) / 100 : 0;
}
