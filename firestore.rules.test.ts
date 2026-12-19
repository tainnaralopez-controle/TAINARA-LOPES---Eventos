import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

/**
 * Simulates the rule invariants from firestore.rules against the Dirty Dozen
 * adversarial payloads documented in security_spec.md.
 */
function simulateReviewCreateRule(
  docId: string,
  payload: Record<string, unknown>,
  serverTimeSentinel: symbol,
): boolean {
  const idValid =
    typeof docId === 'string' &&
    docId.length > 0 &&
    docId.length <= 128 &&
    /^[a-zA-Z0-9_-]+$/.test(docId);
  if (!idValid) return false;

  const requiredKeys = [
    'clientName',
    'company',
    'rating',
    'comment',
    'eventReference',
    'consentToPublish',
    'status',
    'createdAt',
    'photo1Url',
    'photo2Url',
    'photo3Url',
  ];
  const keys = Object.keys(payload);
  if (!requiredKeys.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => requiredKeys.includes(k))) return false;

  const isReviewPhoto = (v: unknown) =>
    typeof v === 'string' &&
    v.length <= 200000 &&
    (v === '' || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v));

  const hasMarkup = (s: string) =>
    /<\s*\/?\s*(script|iframe|object|embed|svg|style)/i.test(s);
  const hasUrl = (s: string) => /(https?:\/\/|www\.)/i.test(s);

  return (
    typeof payload.clientName === 'string' &&
    payload.clientName.length >= 2 &&
    payload.clientName.length <= 80 &&
    !hasMarkup(payload.clientName) &&
    typeof payload.company === 'string' &&
    payload.company.length <= 100 &&
    !hasMarkup(payload.company) &&
    typeof payload.rating === 'number' &&
    Number.isInteger(payload.rating) &&
    payload.rating >= 1 &&
    payload.rating <= 5 &&
    typeof payload.comment === 'string' &&
    payload.comment.length >= 10 &&
    payload.comment.length <= 800 &&
    !hasUrl(payload.comment) &&
    !hasMarkup(payload.comment) &&
    typeof payload.eventReference === 'string' &&
    payload.eventReference.length <= 100 &&
    !hasMarkup(payload.eventReference) &&
    payload.consentToPublish === true &&
    payload.status === 'pending' &&
    payload.createdAt === serverTimeSentinel &&
    isReviewPhoto(payload.photo1Url) &&
    isReviewPhoto(payload.photo2Url) &&
    isReviewPhoto(payload.photo3Url)
  );
}

test('firestore.rules file contains mandatory Eight Pillars security primitives', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes('isValidReviewCreate'));
  assert.ok(rulesText.includes('isValidReviewModeration'));
  assert.ok(rulesText.includes('isValidSocialPost'));
  assert.ok(rulesText.includes('isValidSiteProfile'));
  assert.ok(rulesText.includes('isValidAdminMedia'));
  assert.ok(rulesText.includes('locationAddress'));
  assert.ok(rulesText.includes('isValidHttpsUrl'));
  assert.ok(rulesText.includes('contactEmail.matches'));
  assert.ok(rulesText.includes('whatsappPhone.matches'));
  assert.ok(rulesText.includes('affectedKeys().hasOnly'));
});

test('Dirty Dozen adversarial payloads are rejected by review create invariants', () => {
  const SERVER_TIME = Symbol('request.time');
  const baseValid = {
    clientName: 'Ana Paula',
    company: 'Empresa Exemplo',
    rating: 5,
    comment: 'Excelente acompanhamento e organização impecável.',
    eventReference: 'Workshop Novembro',
    consentToPublish: true,
    status: 'pending',
    createdAt: SERVER_TIME,
    photo1Url: 'data:image/jpeg;base64,AAAA',
    photo2Url: 'data:image/webp;base64,BBBB',
    photo3Url: '',
  };

  assert.equal(simulateReviewCreateRule('rev_001', baseValid, SERVER_TIME), true);

  // 1. Self-approval on create
  assert.equal(
    simulateReviewCreateRule('rev_002', { ...baseValid, status: 'approved' }, SERVER_TIME),
    false,
  );
  // 2. Missing consent
  assert.equal(
    simulateReviewCreateRule('rev_003', { ...baseValid, consentToPublish: false }, SERVER_TIME),
    false,
  );
  // 3. Shadow field injection
  assert.equal(
    simulateReviewCreateRule('rev_004', { ...baseValid, isAdmin: true }, SERVER_TIME),
    false,
  );
  // 4. Client-spoofed timestamp
  assert.equal(
    simulateReviewCreateRule(
      'rev_005',
      { ...baseValid, createdAt: '2020-01-01T00:00:00Z' },
      SERVER_TIME,
    ),
    false,
  );
  // 5. Rating out of bounds / float
  assert.equal(simulateReviewCreateRule('rev_006', { ...baseValid, rating: 6 }, SERVER_TIME), false);
  assert.equal(
    simulateReviewCreateRule('rev_007', { ...baseValid, rating: 4.5 }, SERVER_TIME),
    false,
  );
  // 6. Oversized comment / oversized or non-image photo
  assert.equal(
    simulateReviewCreateRule(
      'rev_008',
      { ...baseValid, comment: 'A'.repeat(2000) },
      SERVER_TIME,
    ),
    false,
  );
  assert.equal(
    simulateReviewCreateRule(
      'rev_009',
      { ...baseValid, photo1Url: 'data:text/html;base64,PHNjcmlwdD4=' },
      SERVER_TIME,
    ),
    false,
  );
  // 11. ID poisoning
  assert.equal(simulateReviewCreateRule('bad/id', baseValid, SERVER_TIME), false);
  assert.equal(simulateReviewCreateRule('a'.repeat(200), baseValid, SERVER_TIME), false);
  // 12. Embedded URL spam & script injection
  assert.equal(
    simulateReviewCreateRule(
      'rev_010',
      { ...baseValid, comment: 'Visite https://spam.example para promoções!' },
      SERVER_TIME,
    ),
    false,
  );
  assert.equal(
    simulateReviewCreateRule(
      'rev_011',
      { ...baseValid, comment: 'Evento ótimo <script>alert(1)</script> mesmo!' },
      SERVER_TIME,
    ),
    false,
  );
});

function simulateSiteProfileUpdateRule(
  existingKeys: string[],
  incoming: Record<string, unknown>,
  authUid: string,
  serverTimeSentinel: symbol,
): boolean {
  const allowedKeys = [
    'heroPortraitUrl',
    'closingPortraitUrl',
    'workPhoto1Url',
    'workPhoto2Url',
    'workPhoto3Url',
    'workPhoto4Url',
    'contactEmail',
    'whatsappPhone',
    'instagramHandle',
    'instagramUrl',
    'locationAddress',
    'locationUrl',
    'updatedAt',
    'updatedBy',
  ];
  const keys = Object.keys(incoming);
  if (!allowedKeys.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowedKeys.includes(k))) return false;

  const isOptionalMedia = (v: unknown) =>
    typeof v === 'string' &&
    v.length <= 2048 &&
    (v === '' || v.startsWith('https://') || v.startsWith('/assets/'));

  const validIncoming =
    isOptionalMedia(incoming.heroPortraitUrl) &&
    isOptionalMedia(incoming.closingPortraitUrl) &&
    isOptionalMedia(incoming.workPhoto1Url) &&
    isOptionalMedia(incoming.workPhoto2Url) &&
    isOptionalMedia(incoming.workPhoto3Url) &&
    isOptionalMedia(incoming.workPhoto4Url) &&
    typeof incoming.contactEmail === 'string' &&
    incoming.contactEmail.length >= 5 &&
    incoming.contactEmail.length <= 160 &&
    typeof incoming.whatsappPhone === 'string' &&
    incoming.whatsappPhone.length >= 8 &&
    incoming.whatsappPhone.length <= 40 &&
    typeof incoming.instagramHandle === 'string' &&
    incoming.instagramHandle.length >= 2 &&
    incoming.instagramHandle.length <= 60 &&
    typeof incoming.instagramUrl === 'string' &&
    incoming.instagramUrl.length >= 10 &&
    incoming.instagramUrl.length <= 500 &&
    incoming.instagramUrl.startsWith('https://') &&
    typeof incoming.locationAddress === 'string' &&
    incoming.locationAddress.length <= 200 &&
    typeof incoming.locationUrl === 'string' &&
    incoming.locationUrl.length <= 500 &&
    (incoming.locationUrl === '' || incoming.locationUrl.startsWith('https://')) &&
    incoming.updatedAt === serverTimeSentinel &&
    incoming.updatedBy === authUid;

  if (!validIncoming) return false;

  // All existing + incoming keys involved in diff must belong to allowedKeys
  const allAffectedKeys = new Set([...existingKeys, ...keys]);
  return Array.from(allAffectedKeys).every((k) => allowedKeys.includes(k));
}

test('SiteProfile update rules permit legacy 4-key upgrade and reject base64 or shadow keys', () => {
  const SERVER_TIME = Symbol('request.time');
  const validPayload = {
    heroPortraitUrl: '',
    closingPortraitUrl: '/assets/aistudio/189e523b-a4cd-4ab3-ab74-f4d6894ed061_afd3aa31.png',
    workPhoto1Url: '',
    workPhoto2Url: '',
    workPhoto3Url: '',
    workPhoto4Url: '',
    contactEmail: 'tainnaralopez@gmail.com',
    whatsappPhone: '(54) 99260-6743',
    instagramHandle: '@eventostainnara',
    instagramUrl: 'https://www.instagram.com/eventostainnara/',
    locationAddress: 'Blue Tree Towers · Caxias do Sul, RS',
    locationUrl: '',
    updatedAt: SERVER_TIME,
    updatedBy: 'uid-admin-1',
  };

  assert.equal(
    simulateSiteProfileUpdateRule(
      ['heroPortraitUrl', 'closingPortraitUrl', 'updatedAt', 'updatedBy'],
      validPayload,
      'uid-admin-1',
      SERVER_TIME,
    ),
    true,
  );

  // Rejects data: URI blob
  assert.equal(
    simulateSiteProfileUpdateRule(
      ['heroPortraitUrl', 'closingPortraitUrl', 'updatedAt', 'updatedBy'],
      { ...validPayload, closingPortraitUrl: 'data:image/png;base64,AAA' },
      'uid-admin-1',
      SERVER_TIME,
    ),
    false,
  );

  // Rejects shadow field
  assert.equal(
    simulateSiteProfileUpdateRule(
      ['heroPortraitUrl', 'closingPortraitUrl', 'updatedAt', 'updatedBy'],
      { ...validPayload, role: 'superadmin' },
      'uid-admin-1',
      SERVER_TIME,
    ),
    false,
  );
});

test('hosting security header configs exist with HSTS, CSP, nosniff, and Referrer-Policy', () => {
  const vercelCfg = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
  const netlifyHeaders = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf8');

  for (const content of [vercelCfg, netlifyHeaders]) {
    assert.ok(content.includes('Strict-Transport-Security'));
    assert.ok(content.includes('Content-Security-Policy'));
    assert.ok(content.includes('X-Content-Type-Options'));
    assert.ok(content.includes('Referrer-Policy'));
    assert.ok(content.includes('Permissions-Policy'));
    assert.ok(content.includes("object-src 'none'"));
  }
});
