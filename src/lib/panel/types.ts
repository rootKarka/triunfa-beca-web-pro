import type { PublicContent } from '@/lib/types';

// Tipos de las respuestas de la API usadas por el panel (mismos nombres de campos que la API).
export type LeadStatus = 'NUEVO' | 'CONTACTADO' | 'INTERESADO' | 'PRE_MATRICULADO' | 'MATRICULADO' | 'PERDIDO';
export type LeadSource = 'FORMULARIO_WEB' | 'CHATBOT' | 'WHATSAPP' | 'PRESENCIAL';
export type AiPriority = 'ALTA' | 'MEDIA' | 'BAJA';
export type Ref = { id: string; name: string };

// ── Inicio ──
export type DashboardData = {
  summary: {
    leadsThisWeek: number;
    leadsLastWeek: number;
    weeklyChange: number | null;
    conversionRate: number;
    pendingPreEnrollments: number;
    activeStudents: number;
    unassignedNewLeads: number;
  };
  leadsByDay: { date: string; count: number }[];
  leadsByLevel: { level: string; count: number }[];
  leadsBySource: { source: LeadSource; label: string; count: number }[];
  funnel: { status: LeadStatus; count: number }[];
  highPriority: {
    id: string; fullName: string; status: LeadStatus; source: LeadSource;
    level: string | null; service: string | null; aiSummary: string | null; createdAt: string;
  }[];
  aiUsageThisMonth: { requests: number; tokens: number; byFeature: { feature: string; requests: number }[] };
};

// ── Solicitudes ──
export type LeadListItem = {
  id: string; fullName: string; phone: string; email: string | null;
  status: LeadStatus; source: LeadSource; aiPriority: AiPriority | null; aiSummary: string | null; createdAt: string;
  level: Ref | null; service: Ref | null; assignedTo: { id: string; fullName: string } | null;
};

export type LeadActivity = {
  id: string; type: 'STATUS_CHANGE' | 'NOTE' | 'CALL' | 'WHATSAPP' | 'ASSIGNMENT' | 'AI';
  fromStatus: LeadStatus | null; toStatus: LeadStatus | null; note: string | null; createdAt: string;
  user: { id: string; fullName: string } | null;
};

export type LeadDetail = LeadListItem & {
  dni: string | null; message: string | null; assignedToId: string | null;
  aiNextAction: string | null; aiClassifiedAt: string | null; updatedAt: string;
  service: (Ref & { slug: string }) | null;
  preEnrollment: { id: string; status: PreEnrollmentStatus } | null;
  activities: LeadActivity[];
  allowedTransitions: LeadStatus[];
};

export type StaffUser = { id: string; fullName: string; role: string; email?: string };

// ── Pre-matrículas ──
export type PreEnrollmentStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export type Shift = Ref & { startTime: string; endTime: string; days?: string };

export type PreEnrollmentListItem = {
  id: string; status: PreEnrollmentStatus; createdAt: string;
  studentFirstName: string; studentLastNameFather: string; studentLastNameMother: string; studentDni: string;
  guardianFullName: string; guardianPhone: string;
  level: Ref; grade: Ref; service: Ref; shift: Shift;
};

export type PreEnrollmentDetail = PreEnrollmentListItem & {
  studentBirthDate: string; studentPhone: string; studentEmail: string;
  guardianDni: string; guardianEmail: string | null;
  reviewedAt: string | null; rejectionReason: string | null;
  lead: { id: string; status: LeadStatus } | null;
  enrollment: { id: string; studentId: string; period: string } | null;
};

export type ApprovalResult = {
  enrollmentId: string; studentId: string; period: string; message: string;
  credentials: { role: 'ALUMNO' | 'APODERADO'; email: string; temporaryPassword: string }[];
};

// ── Catálogo (para filtros y formularios): sale del contenido público ya cacheado ──
export type Catalog = Pick<PublicContent, 'levels' | 'services' | 'shifts'>;

// ── Alumnos ──
export type EnrollmentStatus = 'ACTIVA' | 'RETIRADA' | 'FINALIZADA';

export type StudentListItem = {
  id: string; fullName: string; dni: string; hasAppAccess: boolean;
  enrollment: { period: string; status: EnrollmentStatus; level: Ref & { slug?: string }; grade: string; service: string; shift: string } | null;
  attendanceRate: number | null;
  lastExam: { score: number; maxScore: number; rank: number | null } | null;
};

export type ExamHistoryItem = { examId: string; name: string; date: string; score: number; maxScore: number; rank: number | null };
export type CourseAverage = { course: string; percentage: number };

export type StudentDetail = {
  student: {
    id: string; fullName: string; email: string;
    enrollment: { id: string; period: string; status: EnrollmentStatus; level: Ref; grade: Ref; service: Ref; shift: Shift } | null;
  };
  attendance: { from: string; to: string; expectedDays: number; attendedDays: number; lateDays?: number; rate: number | null; streak: number; markedToday: boolean };
  exams: { count: number; latest: (ExamHistoryItem & { participants: number }) | null; change: number | null; history: ExamHistoryItem[] };
  weakCourses: CourseAverage[];
  strongCourses: CourseAverage[];
  contact: { dni: string; birthDate: string; phone: string; email: string };
  appAccess: { email: string; lastLoginAt: string | null } | null;
  guardians: { id: string; fullName: string; dni: string; phone: string; email: string | null; relationship: string; hasAppAccess: boolean }[];
};

// ── Simulacros ──
export type ExamListItem = {
  id: string; name: string; date: string; maxScore: number; level: Ref & { slug: string };
  participants: number; average: number | null; best: number | null;
};
export type CourseScore = { course: string; correct: number; total: number };
export type ExamDetail = ExamListItem & {
  courseTemplate: { course: string; total: number }[];
  ranking: { rank: number | null; studentId: string; fullName: string; score: number; courses: CourseScore[] }[];
  studentsWithoutResult: { id: string; fullName: string }[];
};

// ── Personal (módulo Usuarios) ──
export type StaffRoleName = 'ADMIN' | 'ASESOR' | 'DOCENTE';
export type StaffAccount = {
  id: string; email: string; fullName: string; role: StaffRoleName; isActive: boolean;
  lastLoginAt: string | null; createdAt: string; openLeads: number; manageable: boolean;
};

// ── Asistencia (lista por grupo) ──
export type AttendanceStatus = 'PRESENTE' | 'TARDANZA';
export type RollStatus = AttendanceStatus | 'AUSENTE'; // ausente = sin registro ese día

export type RollStudent = {
  id: string; fullName: string; dni: string; level: Ref; grade: string; shift: string;
  record: { status: AttendanceStatus; method: 'QR' | 'MANUAL'; markedBy: string | null; at: string } | null;
};

export type AttendanceRoll = {
  date: string; today: string;
  editable: boolean; reason: string | null; canRemoveQr: boolean; tolerance: number;
  students: RollStudent[];
  summary: { total: number; present: number; late: number; absent: number };
};
