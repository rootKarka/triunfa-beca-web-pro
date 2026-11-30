'use client';
// Lógica compartida del CRM de solicitudes: reglas de estado y acceso a datos con React Query.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { LeadActivity, LeadDetail, LeadListItem, LeadSource, LeadStatus, StaffUser } from './types';

// Copia EXACTA de api/src/modules/leads/leads.state.js. La API es la que decide;
// aquí solo sirve para mostrar en el tablero a qué columnas se puede mover cada tarjeta.
const FLOW: LeadStatus[] = ['NUEVO', 'CONTACTADO', 'INTERESADO', 'PRE_MATRICULADO', 'MATRICULADO'];
export function canTransition(from: LeadStatus, to: LeadStatus) {
  if (from === to || from === 'MATRICULADO') return false;
  if (to === 'PERDIDO') return true;
  if (from === 'PERDIDO') return to === 'CONTACTADO';
  if (to === 'MATRICULADO') return from === 'PRE_MATRICULADO';
  return FLOW.indexOf(to) > FLOW.indexOf(from);
}

// Estados que solo pone el sistema (copia de leads.state.js): "Pre-matriculada" al registrar la
// pre-matrícula con sus datos, y "Matriculada" al aprobarla. En el tablero, soltar en
// "Pre-matriculada" abre el formulario de pre-matrícula en vez de cambiar el estado.
export const SYSTEM_ONLY: LeadStatus[] = ['PRE_MATRICULADO', 'MATRICULADO'];
export const canTransitionManually = (from: LeadStatus, to: LeadStatus) => canTransition(from, to) && !SYSTEM_ONLY.includes(to);
export const canRegisterPreEnrollment = (status: LeadStatus) => ['NUEVO', 'CONTACTADO', 'INTERESADO', 'PRE_MATRICULADO'].includes(status);

export type LeadFilters = {
  q?: string; status?: string; source?: string; priority?: string; levelId?: string; assignedToId?: string;
  sort?: string; page?: number;
};

export const leadKeys = {
  all: ['leads'] as const,
  list: (filters: LeadFilters) => ['leads', 'list', filters] as const,
  board: (filters: LeadFilters) => ['leads', 'board', filters] as const,
  detail: (id: string) => ['leads', 'detail', id] as const,
};

export const useLeads = (filters: LeadFilters) =>
  useQuery({
    queryKey: leadKeys.list(filters),
    queryFn: () => api.page<LeadListItem>('admin/leads', { ...filters, limit: 20 }),
    placeholderData: (previous) => previous, // la tabla no parpadea al cambiar de página o filtro
  });

// El tablero muestra hasta 100 solicitudes (las más recientes) con los filtros activos, sin filtrar por estado.
export const useLeadBoard = (filters: LeadFilters, enabled: boolean) =>
  useQuery({
    queryKey: leadKeys.board(filters),
    queryFn: () => api.page<LeadListItem>('admin/leads', { ...filters, status: undefined, page: 1, limit: 100 }),
    enabled,
  });

export const useLead = (id: string | null) =>
  useQuery({ queryKey: leadKeys.detail(id ?? ''), queryFn: () => api.get<LeadDetail>(`admin/leads/${id}`), enabled: Boolean(id) });

export const useStaff = () =>
  useQuery({ queryKey: ['staff'], queryFn: () => api.get<StaffUser[]>('admin/users'), staleTime: 10 * 60_000 });

// Después de cualquier cambio: se refrescan listas, tablero, ficha e inicio.
function useRefreshLeads() {
  const client = useQueryClient();
  return (detail?: LeadDetail) => {
    if (detail) client.setQueryData(leadKeys.detail(detail.id), detail);
    client.invalidateQueries({ queryKey: leadKeys.all });
    client.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

export function useChangeStatus() {
  const refresh = useRefreshLeads();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: LeadStatus; note?: string }) =>
      api.patch<LeadDetail>(`admin/leads/${id}/status`, { status, note }),
    onSuccess: refresh,
  });
}

export function useAssign() {
  const refresh = useRefreshLeads();
  return useMutation({
    mutationFn: ({ id, assignedToId }: { id: string; assignedToId: string | null }) =>
      api.patch<LeadDetail>(`admin/leads/${id}/assign`, { assignedToId }),
    onSuccess: refresh,
  });
}

export function useAddActivity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, type, note }: { id: string; type: 'NOTE' | 'CALL' | 'WHATSAPP'; note: string }) =>
      api.post<LeadActivity>(`admin/leads/${id}/activities`, { type, note }),
    onSuccess: (_activity, { id }) => client.invalidateQueries({ queryKey: leadKeys.detail(id) }),
  });
}

export function useClassify() {
  const refresh = useRefreshLeads();
  return useMutation({
    mutationFn: (id: string) => api.post<{ priority: string; summary: string; nextAction: string }>(`admin/leads/${id}/ai/classify`),
    onSuccess: () => refresh(),
  });
}

export const useWhatsappDraft = () =>
  useMutation({ mutationFn: (id: string) => api.post<{ draft: string; whatsappUrl: string }>(`admin/leads/${id}/ai/whatsapp-draft`) });

export type NewLead = {
  fullName: string; phone: string; dni?: string; email?: string; levelId?: string; serviceId?: string; message?: string;
  source: Extract<LeadSource, 'PRESENCIAL' | 'WHATSAPP'>;
};

export function useCreateLead() {
  const refresh = useRefreshLeads();
  return useMutation({ mutationFn: (body: NewLead) => api.post<LeadDetail>('admin/leads', body), onSuccess: (lead) => refresh(lead) });
}

export const whatsappUrl = (phone: string, text = '') => `https://wa.me/51${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// Datos que el formulario de pre-matrícula toma de la solicitud para prellenar.
export type LeadForPreEnrollment = {
  id: string; fullName: string; phone: string; email: string | null; dni?: string | null;
  level: { id: string } | null; service: { id: string } | null;
};

export type PreEnrollmentInput = {
  student: { firstName: string; lastNameFather: string; lastNameMother: string; dni: string; birthDate: string; phone: string; email: string };
  academic: { levelId: string; gradeId: string; serviceId: string; shiftId: string };
  guardian: { fullName: string; dni: string; phone: string; email?: string };
};

export function useCreatePreEnrollmentFromLead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ leadId, body }: { leadId: string; body: PreEnrollmentInput }) =>
      api.post<{ id: string }>(`admin/pre-enrollments/from-lead/${leadId}`, body),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: leadKeys.all });
      client.invalidateQueries({ queryKey: ['pre-enrollments'] });
      client.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
