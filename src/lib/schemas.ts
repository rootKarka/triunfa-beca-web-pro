// Validación de los formularios. Son las MISMAS reglas que aplica la API
// (api/src/shared/validators.js), así el usuario ve el error antes de enviar y la API igual lo revalida.
import { z } from 'zod';

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(emptyToUndefined, schema.optional());

const uuid = z.string().uuid('Selecciona una opción');
const requiredSelect = (message: string) => z.string({ message }).min(1, message).pipe(uuid);

const dni = z.string().trim().regex(/^\d{8}$/, 'El DNI debe tener 8 dígitos');
const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, ''))
  .pipe(z.string().regex(/^9\d{8}$/, 'El celular debe tener 9 dígitos y empezar con 9'));
const email = z.string().trim().toLowerCase().email('Correo inválido').max(160);
const name = (max = 120) =>
  z.string().trim().min(2, 'Debe tener al menos 2 caracteres').max(max, `Máximo ${max} caracteres`);
const consent = z.literal(true, { message: 'Debes aceptar el tratamiento de tus datos personales' });

const birthDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresa la fecha de nacimiento')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date <= new Date() && date.getUTCFullYear() >= 1960;
  }, 'Fecha de nacimiento inválida');

// ── Formulario "¿Quieres más información?" ──
export const leadSchema = z.object({
  fullName: name(),
  dni: optional(dni),
  phone,
  email: optional(email),
  levelId: optional(uuid),
  serviceId: optional(uuid),
  message: optional(z.string().trim().max(1000, 'Máximo 1000 caracteres')),
  consent,
});
export type LeadInput = z.input<typeof leadSchema>;

// ── Pre-matrícula en 3 pasos (cada paso se valida antes de avanzar) ──
export const studentStep = z.object({
  firstName: name(60),
  lastNameFather: name(60),
  lastNameMother: name(60),
  dni,
  birthDate,
  phone,
  email,
});

export const academicStep = z.object({
  levelId: requiredSelect('Selecciona el nivel'),
  gradeId: requiredSelect('Selecciona el grado'),
  serviceId: requiredSelect('Selecciona el servicio'),
  shiftId: requiredSelect('Selecciona el turno'),
});

export const guardianStep = z.object({
  fullName: name(),
  dni,
  phone,
  email: optional(email),
});

export const preEnrollmentSchema = z.object({
  student: studentStep,
  academic: academicStep,
  guardian: guardianStep,
  consent,
});
export type PreEnrollmentInput = z.input<typeof preEnrollmentSchema>;

// Convierte los errores de Zod en { "campo": "mensaje" } (el primero de cada campo).
export function fieldErrorsOf(error: z.ZodError, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = prefix + issue.path.join('.');
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
