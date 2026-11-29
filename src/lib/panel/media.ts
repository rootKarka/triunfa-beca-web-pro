'use client';
// Subida de fotos firmada: la API firma, el navegador sube directo a Cloudinary
// (la foto no pasa por Render ni por Vercel, y el secreto de Cloudinary nunca sale de la API).
import { api, ApiError } from './client';

export type MediaFolder = 'secciones' | 'talleres' | 'ingresantes' | 'niveles' | 'general';
export type UploadedImage = { url: string; publicId: string; width: number; height: number };

type Signature = { uploadUrl: string; apiKey: string; timestamp: number; folder: string; signature: string };

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_MB = 8;

export function checkImage(file: File) {
  if (!TYPES.includes(file.type)) return 'Usa una foto JPG, PNG, WEBP o AVIF.';
  if (file.size > MAX_MB * 1024 * 1024) return `La foto pesa más de ${MAX_MB} MB. Redúcela e intenta de nuevo.`;
  return null;
}

export async function uploadImage(file: File, folder: MediaFolder): Promise<UploadedImage> {
  const problem = checkImage(file);
  if (problem) throw new ApiError(400, 'INVALID_FILE', problem);

  const sig = await api.post<Signature>('admin/cms/media/signature', { folder });
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('signature', sig.signature);

  const response = await fetch(sig.uploadUrl, { method: 'POST', body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, 'UPLOAD_FAILED', data?.error?.message ?? 'Cloudinary no aceptó la foto.');
  return { url: data.secure_url, publicId: data.public_id, width: data.width, height: data.height };
}

// Miniatura liviana para el panel (Cloudinary recorta y comprime al vuelo).
export function thumb(url: string, width = 320) {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`);
}
