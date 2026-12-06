// Utilidades de presentación.
import type { Settings } from './types';

// "15:00" → "3:00 p. m."
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.'; // espacios que no se cortan
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')}\u00a0${suffix}`;
}

export const isMorning = (hhmm: string) => Number(hhmm.split(':')[0]) < 12;

export function whatsappLink(settings: Settings, text = 'Hola, quisiera información sobre Academia Newton.') {
  if (!settings.whatsapp) return null;
  return `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function telLink(phone?: string) {
  return phone ? `tel:+51${phone.replace(/\D/g, '')}` : null;
}

export function mapsSearchLink(settings: Settings) {
  if (settings.mapsUrl) return settings.mapsUrl;
  const query = [settings.address, settings.city].filter(Boolean).join(', ');
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
