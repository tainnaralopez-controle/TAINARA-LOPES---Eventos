import type {
  ReviewFormInput,
  SiteProfileSettings,
  SocialPostFormInput,
} from '../types';

export const REVIEW_LIMITS = {
  CLIENT_NAME_MIN: 2,
  CLIENT_NAME_MAX: 80,
  COMPANY_MAX: 100,
  COMMENT_MIN: 10,
  COMMENT_MAX: 800,
  EVENT_REF_MAX: 100,
  MIN_FILL_DURATION_MS: 2000,
  COOLDOWN_MS: 45_000,
} as const;

export const SOCIAL_LIMITS = {
  IMAGE_URL_MIN: 5,
  IMAGE_URL_MAX: 2048,
  CAPTION_MIN: 4,
  CAPTION_MAX: 240,
  POST_URL_MIN: 12,
  POST_URL_MAX: 500,
  ORDER_MIN: 0,
  ORDER_MAX: 100,
} as const;

export const PROFILE_LIMITS = {
  URL_MAX: 2048,
  EMAIL_MIN: 5,
  EMAIL_MAX: 160,
  PHONE_MIN: 8,
  PHONE_MAX: 40,
  INSTAGRAM_HANDLE_MIN: 2,
  INSTAGRAM_HANDLE_MAX: 60,
  INSTAGRAM_URL_MIN: 10,
  INSTAGRAM_URL_MAX: 500,
  LOCATION_ADDRESS_MAX: 200,
  LOCATION_URL_MAX: 500,
} as const;

export interface SpamCheckContext {
  elapsedMs: number;
  lastSubmittedAtMs: number | null;
  nowMs: number;
}

export interface ValidationErrors {
  [field: string]: string;
}

export interface ReviewValidationResult {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: {
    clientName: string;
    company: string;
    rating: number;
    comment: string;
    eventReference: string;
    consentToPublish: boolean;
    photo1Url: string;
    photo2Url: string;
    photo3Url: string;
  };
}

export function isValidHttpsUrl(value: string): boolean {
  if (!value || /[\s"'<>]/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function isValidAssetOrHttpsUrl(value: string): boolean {
  return (
    isValidHttpsUrl(value) ||
    (value.startsWith('/assets/') && !/[\s"'<>]/.test(value)) ||
    /^media:[a-zA-Z0-9_-]+$/.test(value)
  );
}

export function isValidReviewPhotoDataUrl(value: string): boolean {
  if (value === '') return true;
  if (value.length > 200_000) return false;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function normalizeOptionalHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/assets/') ||
    /^media:[a-zA-Z0-9_-]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (!hasExplicitScheme && !trimmed.startsWith('/') && /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function containsSuspiciousMarkup(text: string): boolean {
  return (
    /<\s*\/?\s*(script|iframe|object|embed|svg|style)\b/i.test(text) ||
    /\bon(error|load|click|mouseover|focus)\s*=/i.test(text) ||
    /\bjavascript\s*:/i.test(text)
  );
}

export function containsSuspiciousSpamContent(text: string): boolean {
  const lower = text.toLowerCase();
  if (lower.includes('http://') || lower.includes('https://') || lower.includes('www.')) {
    return true;
  }
  if (containsSuspiciousMarkup(text)) {
    return true;
  }
  // Block repetitive gibberish bursts such as 8+ identical characters in a row
  if (/(.)\1{7,}/.test(text)) {
    return true;
  }
  return false;
}

export function validateReviewInput(
  input: ReviewFormInput,
  spamContext: SpamCheckContext,
): ReviewValidationResult {
  const errors: ValidationErrors = {};

  const clientName = input.clientName.trim();
  const company = input.company.trim();
  const comment = input.comment.trim();
  const eventReference = input.eventReference.trim();
  const rating = Number(input.rating);

  if (input.honeypot && input.honeypot.trim().length > 0) {
    errors.form = 'Não foi possível validar o envio. Tente novamente.';
  }

  if (spamContext.elapsedMs < REVIEW_LIMITS.MIN_FILL_DURATION_MS) {
    errors.form = 'Aguarde um instante antes de enviar sua avaliação.';
  }

  if (
    spamContext.lastSubmittedAtMs !== null &&
    spamContext.nowMs - spamContext.lastSubmittedAtMs < REVIEW_LIMITS.COOLDOWN_MS
  ) {
    errors.form = 'Sua última avaliação acabou de ser enviada. Aguarde alguns segundos antes de enviar outra.';
  }

  if (clientName.length < REVIEW_LIMITS.CLIENT_NAME_MIN) {
    errors.clientName = 'Informe seu nome (mínimo de 2 caracteres).';
  } else if (clientName.length > REVIEW_LIMITS.CLIENT_NAME_MAX) {
    errors.clientName = `O nome deve ter no máximo ${REVIEW_LIMITS.CLIENT_NAME_MAX} caracteres.`;
  } else if (containsSuspiciousMarkup(clientName)) {
    errors.clientName = 'Use apenas texto simples no nome.';
  }

  if (company.length > REVIEW_LIMITS.COMPANY_MAX) {
    errors.company = `A empresa deve ter no máximo ${REVIEW_LIMITS.COMPANY_MAX} caracteres.`;
  } else if (containsSuspiciousMarkup(company)) {
    errors.company = 'Use apenas texto simples no nome da empresa.';
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Selecione uma nota de 1 a 5 estrelas.';
  }

  if (comment.length < REVIEW_LIMITS.COMMENT_MIN) {
    errors.comment = 'Conte um pouco sobre sua experiência (mínimo de 10 caracteres).';
  } else if (comment.length > REVIEW_LIMITS.COMMENT_MAX) {
    errors.comment = `O comentário deve ter no máximo ${REVIEW_LIMITS.COMMENT_MAX} caracteres.`;
  } else if (containsSuspiciousSpamContent(comment)) {
    errors.comment = 'Por segurança, evite inserir links, códigos ou sequências repetidas no comentário.';
  }

  if (eventReference.length > REVIEW_LIMITS.EVENT_REF_MAX) {
    errors.eventReference = `A identificação do evento deve ter no máximo ${REVIEW_LIMITS.EVENT_REF_MAX} caracteres.`;
  } else if (containsSuspiciousMarkup(eventReference)) {
    errors.eventReference = 'Use apenas texto simples na identificação do evento.';
  }

  if (!input.consentToPublish) {
    errors.consentToPublish = 'Marque a caixa autorizando a publicação da sua avaliação.';
  }

  const rawPhotos = Array.isArray(input.photoUrls) ? input.photoUrls : [];
  if (rawPhotos.length > 3) {
    errors.photos = 'Você pode enviar no máximo 3 fotografias na avaliação.';
  }

  const trimmedPhotos = rawPhotos
    .slice(0, 3)
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter((p) => p.length > 0);

  for (const photo of trimmedPhotos) {
    if (!isValidReviewPhotoDataUrl(photo)) {
      errors.photos = 'Uma das fotos enviadas ultrapassa o tamanho permitido ou não é uma imagem válida.';
      break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      clientName,
      company,
      rating: Number.isInteger(rating) ? rating : 0,
      comment,
      eventReference,
      consentToPublish: Boolean(input.consentToPublish),
      photo1Url: trimmedPhotos[0] ?? '',
      photo2Url: trimmedPhotos[1] ?? '',
      photo3Url: trimmedPhotos[2] ?? '',
    },
  };
}

export function validateSocialPostInput(input: SocialPostFormInput): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: SocialPostFormInput;
} {
  const errors: ValidationErrors = {};
  const imageUrl = normalizeOptionalHttpsUrl(input.imageUrl);
  const caption = input.caption.trim();
  const postUrl = normalizeOptionalHttpsUrl(input.postUrl);
  const displayOrder = Number(input.displayOrder);

  if (
    imageUrl.length < SOCIAL_LIMITS.IMAGE_URL_MIN ||
    imageUrl.length > SOCIAL_LIMITS.IMAGE_URL_MAX ||
    !isValidAssetOrHttpsUrl(imageUrl)
  ) {
    errors.imageUrl = 'Informe uma URL HTTPS válida ou um caminho /assets/ da galeria.';
  }

  if (caption.length < SOCIAL_LIMITS.CAPTION_MIN || caption.length > SOCIAL_LIMITS.CAPTION_MAX) {
    errors.caption = `A legenda deve ter entre ${SOCIAL_LIMITS.CAPTION_MIN} e ${SOCIAL_LIMITS.CAPTION_MAX} caracteres.`;
  }

  if (
    postUrl.length < SOCIAL_LIMITS.POST_URL_MIN ||
    postUrl.length > SOCIAL_LIMITS.POST_URL_MAX ||
    !isValidHttpsUrl(postUrl)
  ) {
    errors.postUrl = 'Informe um link HTTPS válido para a publicação no Instagram.';
  }

  if (!Number.isInteger(displayOrder) || displayOrder < SOCIAL_LIMITS.ORDER_MIN || displayOrder > SOCIAL_LIMITS.ORDER_MAX) {
    errors.displayOrder = 'A ordem de exibição deve ser um número inteiro entre 0 e 100.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      imageUrl,
      caption,
      postUrl,
      displayOrder: Number.isInteger(displayOrder) ? displayOrder : 0,
    },
  };
}

export function validateProfileImageUrl(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed === '') return null;
  if (trimmed.length > PROFILE_LIMITS.URL_MAX) {
    return `O link deve ter no máximo ${PROFILE_LIMITS.URL_MAX} caracteres.`;
  }
  if (!isValidAssetOrHttpsUrl(trimmed)) {
    return 'Use um endereço HTTPS válido ou caminho /assets/.';
  }
  return null;
}

export function validateSiteProfileInput(input: SiteProfileSettings): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: SiteProfileSettings;
} {
  const errors: ValidationErrors = {};
  const heroPortraitUrl = normalizeOptionalHttpsUrl(input.heroPortraitUrl);
  const closingPortraitUrl = normalizeOptionalHttpsUrl(input.closingPortraitUrl);
  const workPhoto1Url = normalizeOptionalHttpsUrl(input.workPhoto1Url);
  const workPhoto2Url = normalizeOptionalHttpsUrl(input.workPhoto2Url);
  const workPhoto3Url = normalizeOptionalHttpsUrl(input.workPhoto3Url);
  const workPhoto4Url = normalizeOptionalHttpsUrl(input.workPhoto4Url);
  const contactEmail = input.contactEmail.trim();
  const whatsappPhone = input.whatsappPhone.trim();
  const instagramHandleRaw = input.instagramHandle.trim();
  const instagramHandle = instagramHandleRaw
    ? instagramHandleRaw.startsWith('@')
      ? instagramHandleRaw
      : `@${instagramHandleRaw}`
    : '';
  const instagramUrl = normalizeOptionalHttpsUrl(input.instagramUrl);
  const locationAddress = input.locationAddress.trim();
  const locationUrl = normalizeOptionalHttpsUrl(input.locationUrl);

  const imgFields: Array<[string, string]> = [
    ['closingPortraitUrl', closingPortraitUrl],
    ['workPhoto1Url', workPhoto1Url],
    ['workPhoto2Url', workPhoto2Url],
    ['workPhoto3Url', workPhoto3Url],
    ['workPhoto4Url', workPhoto4Url],
  ];

  for (const [key, value] of imgFields) {
    const err = validateProfileImageUrl(value);
    if (err) errors[key] = err;
  }

  if (
    contactEmail.length < PROFILE_LIMITS.EMAIL_MIN ||
    contactEmail.length > PROFILE_LIMITS.EMAIL_MAX ||
    !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(contactEmail)
  ) {
    errors.contactEmail = 'Informe um e-mail comercial válido.';
  }

  const phoneDigits = whatsappPhone.replace(/\D/g, '');
  if (
    whatsappPhone.length < PROFILE_LIMITS.PHONE_MIN ||
    whatsappPhone.length > PROFILE_LIMITS.PHONE_MAX ||
    !/^[0-9+()\-\s]+$/.test(whatsappPhone) ||
    phoneDigits.length < 8 ||
    phoneDigits.length > 15
  ) {
    errors.whatsappPhone = 'Informe um número de telefone/WhatsApp válido com DDD.';
  }

  if (
    instagramHandle.length < PROFILE_LIMITS.INSTAGRAM_HANDLE_MIN ||
    instagramHandle.length > PROFILE_LIMITS.INSTAGRAM_HANDLE_MAX
  ) {
    errors.instagramHandle = 'Informe o usuário da rede social (ex.: @eventostainnara).';
  }

  if (
    instagramUrl.length < PROFILE_LIMITS.INSTAGRAM_URL_MIN ||
    instagramUrl.length > PROFILE_LIMITS.INSTAGRAM_URL_MAX ||
    !isValidHttpsUrl(instagramUrl)
  ) {
    errors.instagramUrl = 'Informe o link completo HTTPS da rede social.';
  }

  if (locationAddress.length > PROFILE_LIMITS.LOCATION_ADDRESS_MAX) {
    errors.locationAddress = `A localização deve ter no máximo ${PROFILE_LIMITS.LOCATION_ADDRESS_MAX} caracteres.`;
  }

  if (locationUrl) {
    if (
      locationUrl.length > PROFILE_LIMITS.LOCATION_URL_MAX ||
      !isValidHttpsUrl(locationUrl)
    ) {
      errors.locationUrl = 'O link do mapa deve começar com https://.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      heroPortraitUrl,
      closingPortraitUrl,
      workPhoto1Url,
      workPhoto2Url,
      workPhoto3Url,
      workPhoto4Url,
      contactEmail,
      whatsappPhone,
      instagramHandle,
      instagramUrl,
      locationAddress,
      locationUrl,
    },
  };
}
