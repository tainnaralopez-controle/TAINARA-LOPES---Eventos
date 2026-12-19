import type { SiteProfileSettings } from '../types';

export const CONTACT_INFO = {
  name: 'Tainara Lopez',
  role: 'Setor de Eventos',
  hotel: 'Blue Tree Towers Caxias do Sul',
  whatsappDisplay: '(54) 99260-6743',
  whatsappBaseUrl: 'https://wa.me/5554992606743',
  defaultWhatsappMessage:
    'Olá, Tainara! Conheci sua página e gostaria de conversar sobre um evento no Blue Tree Towers Caxias do Sul.',
  email: 'tainnaralopez@gmail.com',
  instagramHandle: '@eventostainnara',
  instagramUrl: 'https://www.instagram.com/eventostainnara/',
  locationAddress: 'Blue Tree Towers · Caxias do Sul, RS',
  locationUrl: '',
} as const;

export const DEFAULT_CLOSING_PORTRAIT = '/assets/aistudio/image_20b9a1be.png';

export const DEFAULT_WORK_PHOTO_URLS = [
  '/assets/aistudio/image_20b9a1be.png',
  '/assets/aistudio/image_1982f082.png',
  '/assets/aistudio/image_9a4511d7.png',
  '/assets/aistudio/3ccee3af-654d-45e9-9b60-1e5085023158_b546a713.png',
] as const;

export const DEFAULT_SITE_PROFILE: SiteProfileSettings = {
  heroPortraitUrl: '',
  closingPortraitUrl: '',
  workPhoto1Url: '',
  workPhoto2Url: '',
  workPhoto3Url: '',
  workPhoto4Url: '',
  contactEmail: CONTACT_INFO.email,
  whatsappPhone: CONTACT_INFO.whatsappDisplay,
  instagramHandle: CONTACT_INFO.instagramHandle,
  instagramUrl: CONTACT_INFO.instagramUrl,
  locationAddress: CONTACT_INFO.locationAddress,
  locationUrl: CONTACT_INFO.locationUrl,
};

export function normalizeWhatsAppDigits(phoneInput?: string): string {
  const digits = (phoneInput ?? CONTACT_INFO.whatsappDisplay).replace(/\D/g, '');
  if (!digits || digits.length < 8 || digits.length > 15) {
    return '5554992606743';
  }
  if (digits.length <= 11 && !digits.startsWith('55')) {
    return `55${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(
  customMessage?: string,
  phoneInput?: string,
): string {
  const message = (customMessage ?? CONTACT_INFO.defaultWhatsappMessage)
    .trim()
    .slice(0, 500);
  const digits = normalizeWhatsAppDigits(phoneInput);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function sanitizeHttpsUrl(raw?: string | null, fallback = ''): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return fallback;
    return parsed.toString();
  } catch {
    return fallback;
  }
}

export function sanitizeMailtoEmail(
  raw?: string | null,
  fallback: string = CONTACT_INFO.email,
): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed.length > 160) return fallback;
  if (!/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(trimmed)) return fallback;
  return trimmed;
}
