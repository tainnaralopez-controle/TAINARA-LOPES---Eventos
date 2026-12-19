import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateReviewInput,
  validateSocialPostInput,
  validateProfileImageUrl,
  validateSiteProfileInput,
  REVIEW_LIMITS,
} from './validation';
import {
  buildMediaToken,
  extractMediaIdFromToken,
  isAllowedCompressedImageDataUrl,
  resolveMediaSource,
  sanitizeMediaLabel,
} from './imageUpload';
import { calculateReviewStats, filterPublicReviews } from './reviews';
import {
  buildWhatsAppUrl,
  DEFAULT_SITE_PROFILE,
  sanitizeHttpsUrl,
  sanitizeMailtoEmail,
} from './whatsapp';
import type { ReviewRecord } from '../types';

const validSpamCtx = {
  elapsedMs: 5000,
  lastSubmittedAtMs: null,
  nowMs: 100_000,
};

const SAMPLE_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/';

test('validateReviewInput accepts valid consented review with up to 3 photos', () => {
  const result = validateReviewInput(
    {
      clientName: 'Mariana Costa',
      company: 'Serra Tech',
      rating: 5,
      comment: 'Atendimento muito atencioso do planejamento ao encerramento do nosso encontro.',
      eventReference: 'Encontro Anual',
      consentToPublish: true,
      honeypot: '',
      photoUrls: [SAMPLE_JPEG_DATA_URL, SAMPLE_JPEG_DATA_URL],
    },
    validSpamCtx,
  );
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.sanitized.clientName, 'Mariana Costa');
  assert.equal(result.sanitized.rating, 5);
  assert.equal(result.sanitized.photo1Url, SAMPLE_JPEG_DATA_URL);
  assert.equal(result.sanitized.photo2Url, SAMPLE_JPEG_DATA_URL);
  assert.equal(result.sanitized.photo3Url, '');
});

test('validateReviewInput rejects invalid or excessive review photos', () => {
  const invalidMime = validateReviewInput(
    {
      clientName: 'Mariana Costa',
      company: '',
      rating: 5,
      comment: 'Excelente organização e suporte em toda a convenção.',
      eventReference: '',
      consentToPublish: true,
      honeypot: '',
      photoUrls: ['data:text/html;base64,PHNjcmlwdD4='],
    },
    validSpamCtx,
  );
  assert.equal(invalidMime.valid, false);
  assert.ok(invalidMime.errors.photos);

  const tooMany = validateReviewInput(
    {
      clientName: 'Mariana Costa',
      company: '',
      rating: 5,
      comment: 'Excelente organização e suporte em toda a convenção.',
      eventReference: '',
      consentToPublish: true,
      honeypot: '',
      photoUrls: [
        SAMPLE_JPEG_DATA_URL,
        SAMPLE_JPEG_DATA_URL,
        SAMPLE_JPEG_DATA_URL,
        SAMPLE_JPEG_DATA_URL,
      ],
    },
    validSpamCtx,
  );
  assert.equal(tooMany.valid, false);
  assert.ok(tooMany.errors.photos);
});

test('validateReviewInput blocks empty form and missing consent', () => {
  const result = validateReviewInput(
    {
      clientName: '',
      company: '',
      rating: 0,
      comment: '',
      eventReference: '',
      consentToPublish: false,
      honeypot: '',
    },
    validSpamCtx,
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.clientName);
  assert.ok(result.errors.rating);
  assert.ok(result.errors.comment);
  assert.ok(result.errors.consentToPublish);
});

test('validateReviewInput blocks honeypot, fast bot submission, cooldown, and URL spam', () => {
  const botResult = validateReviewInput(
    {
      clientName: 'Bot User',
      company: '',
      rating: 5,
      comment: 'Confira ofertas em https://spam.example.com agora mesmo!',
      eventReference: '',
      consentToPublish: true,
      honeypot: 'http://bot-filled.example',
    },
    {
      elapsedMs: 300,
      lastSubmittedAtMs: 90_000,
      nowMs: 100_000,
    },
  );
  assert.equal(botResult.valid, false);
  assert.ok(botResult.errors.form);
  assert.ok(botResult.errors.comment);
});

test('validateReviewInput enforces max comment length matching blueprint', () => {
  const tooLong = 'a'.repeat(REVIEW_LIMITS.COMMENT_MAX + 1);
  const result = validateReviewInput(
    {
      clientName: 'Carlos Souza',
      company: '',
      rating: 4,
      comment: tooLong,
      eventReference: '',
      consentToPublish: true,
      honeypot: '',
    },
    validSpamCtx,
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.comment);
});

test('calculateReviewStats ignores unapproved or unconsented reviews and returns null when empty', () => {
  const emptyStats = calculateReviewStats([]);
  assert.equal(emptyStats.count, 0);
  assert.equal(emptyStats.average, null);

  const mixed: ReviewRecord[] = [
    {
      id: '1',
      clientName: 'Cliente A',
      company: '',
      rating: 5,
      comment: 'Excelente organização durante todo o evento.',
      eventReference: '',
      consentToPublish: true,
      status: 'approved',
      createdAtMs: 1,
    },
    {
      id: '2',
      clientName: 'Cliente B',
      company: '',
      rating: 4,
      comment: 'Atendimento próximo e muito ágil.',
      eventReference: '',
      consentToPublish: true,
      status: 'approved',
      createdAtMs: 2,
    },
    {
      id: '3',
      clientName: 'Cliente C',
      company: '',
      rating: 1,
      comment: 'Ainda pendente de moderação.',
      eventReference: '',
      consentToPublish: true,
      status: 'pending',
      createdAtMs: 3,
    },
    {
      id: '4',
      clientName: 'Cliente D',
      company: '',
      rating: 2,
      comment: 'Sem autorização de publicação.',
      eventReference: '',
      consentToPublish: false,
      status: 'approved',
      createdAtMs: 4,
    },
  ];

  const publicOnly = filterPublicReviews(mixed);
  assert.equal(publicOnly.length, 2);

  const stats = calculateReviewStats(mixed);
  assert.equal(stats.count, 2);
  assert.equal(stats.average, 4.5);
});

test('validateSocialPostInput validates HTTPS/local/media image and Instagram link', () => {
  const bad = validateSocialPostInput({
    imageUrl: 'http://insecure.example/img.jpg',
    caption: 'Ok',
    postUrl: 'http://instagram.com/p/123',
    displayOrder: -1,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.imageUrl);
  assert.ok(bad.errors.caption);
  assert.ok(bad.errors.postUrl);
  assert.ok(bad.errors.displayOrder);

  const good = validateSocialPostInput({
    imageUrl: 'media:med_abc123',
    caption: 'Preparação cuidadosa para reunião corporativa.',
    postUrl: 'https://www.instagram.com/eventostainnara/',
    displayOrder: 1,
  });
  assert.equal(good.valid, true);
  assert.equal(good.sanitized.imageUrl, 'media:med_abc123');
});

test('validateProfileImageUrl allows empty, assets, https, or media tokens and rejects invalid schemes', () => {
  assert.equal(validateProfileImageUrl(''), null);
  assert.equal(validateProfileImageUrl('/assets/aistudio/image_b8a95d3d.png'), null);
  assert.equal(validateProfileImageUrl('https://example.com/photo.jpg'), null);
  assert.equal(validateProfileImageUrl('media:med_sample01'), null);
  assert.ok(validateProfileImageUrl('javascript:alert(1)'));
});

test('validateSiteProfileInput validates email, phone, social handle/url, location, and media tokens', () => {
  const ok = validateSiteProfileInput({
    ...DEFAULT_SITE_PROFILE,
    instagramHandle: 'eventostainnara',
    instagramUrl: 'www.instagram.com/eventostainnara/',
    locationAddress: 'R. Pinheiro Machado, 2867 · Caxias do Sul, RS',
    locationUrl: 'maps.app.goo.gl/blueTreeCaxias',
    closingPortraitUrl: 'media:med_closing01',
    workPhoto1Url: '/assets/aistudio/189e523b-a4cd-4ab3-ab74-f4d6894ed061_afd3aa31.png',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.instagramHandle, '@eventostainnara');
  assert.equal(ok.sanitized.instagramUrl, 'https://www.instagram.com/eventostainnara/');
  assert.equal(ok.sanitized.locationUrl, 'https://maps.app.goo.gl/blueTreeCaxias');
  assert.equal(ok.sanitized.closingPortraitUrl, 'media:med_closing01');

  const invalid = validateSiteProfileInput({
    ...DEFAULT_SITE_PROFILE,
    contactEmail: 'invalid-email',
    whatsappPhone: '123',
    instagramUrl: 'http://instagram.com/insecure',
    locationUrl: 'javascript:alert(1)',
    closingPortraitUrl: 'data:image/png;base64,abc',
    workPhoto1Url: 'http://insecure.example/1.jpg',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.contactEmail);
  assert.ok(invalid.errors.whatsappPhone);
  assert.ok(invalid.errors.instagramUrl);
  assert.ok(invalid.errors.locationUrl);
  assert.ok(invalid.errors.closingPortraitUrl);
  assert.ok(invalid.errors.workPhoto1Url);
});

test('imageUpload helpers handle media tokens, labels, and compressed image checks cleanly', () => {
  const token = buildMediaToken('med_xyz123');
  assert.equal(token, 'media:med_xyz123');
  assert.equal(extractMediaIdFromToken(token), 'med_xyz123');
  assert.equal(extractMediaIdFromToken('https://example.com/a.jpg'), null);

  const mediaMap = { med_xyz123: SAMPLE_JPEG_DATA_URL };
  assert.equal(resolveMediaSource(token, mediaMap), SAMPLE_JPEG_DATA_URL);
  assert.equal(resolveMediaSource('media:missing_id', mediaMap), '');
  assert.equal(resolveMediaSource('/assets/a.png', mediaMap), '/assets/a.png');

  assert.equal(sanitizeMediaLabel('Foto_Salao-Principal.JPG'), 'Foto Salao Principal');
  assert.equal(sanitizeMediaLabel('   .png'), 'Fotografia enviada');

  assert.equal(isAllowedCompressedImageDataUrl(SAMPLE_JPEG_DATA_URL, 190_000), true);
  assert.equal(isAllowedCompressedImageDataUrl('data:image/svg+xml;base64,AAAA', 190_000), false);
});

test('buildWhatsAppUrl generates properly encoded wa.me link for default and custom phones', () => {
  const url = buildWhatsAppUrl();
  assert.ok(url.startsWith('https://wa.me/5554992606743?text='));
  assert.ok(url.includes(encodeURIComponent('Blue Tree Towers Caxias do Sul')));

  const customUrl = buildWhatsAppUrl(undefined, '(54) 99988-7766');
  assert.ok(customUrl.startsWith('https://wa.me/5554999887766?text='));

  // Rejects overly long or empty phone inputs by falling back to official number
  const badPhoneUrl = buildWhatsAppUrl('Olá', '123456789012345678901');
  assert.ok(badPhoneUrl.startsWith('https://wa.me/5554992606743?text='));
});

test('validateReviewInput rejects script tags and event-handler payloads', () => {
  const xss = validateReviewInput(
    {
      clientName: '<script>alert(1)</script>',
      company: 'Empresa <iframe src="x">',
      rating: 5,
      comment: 'Excelente evento <img src=x onerror=alert(1)> no hotel.',
      eventReference: 'Evento javascript:alert(1)',
      consentToPublish: true,
      honeypot: '',
    },
    validSpamCtx,
  );
  assert.equal(xss.valid, false);
  assert.ok(xss.errors.clientName);
  assert.ok(xss.errors.company);
  assert.ok(xss.errors.comment);
  assert.ok(xss.errors.eventReference);
});

test('sanitizeHttpsUrl and sanitizeMailtoEmail block unsafe schemes and query injection', () => {
  assert.equal(
    sanitizeHttpsUrl('https://www.instagram.com/eventostainnara/', ''),
    'https://www.instagram.com/eventostainnara/',
  );
  assert.equal(sanitizeHttpsUrl('javascript:alert(1)', 'https://safe.example/'), 'https://safe.example/');
  assert.equal(sanitizeHttpsUrl('http://insecure.example/', ''), '');
  assert.equal(sanitizeHttpsUrl('data:text/html,hi', ''), '');

  assert.equal(sanitizeMailtoEmail('cliente@empresa.com.br'), 'cliente@empresa.com.br');
  assert.equal(
    sanitizeMailtoEmail('vitima@empresa.com?subject=Phishing&body=hack'),
    'tainnaralopez@gmail.com',
  );
});
