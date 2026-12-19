import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTRACTING_STEPS,
  EVENT_FORMAT_CATEGORIES,
  getEventCategoryById,
  getModularSpaceById,
  MODULAR_SPACES,
  STRUCTURE_SERVICES,
} from './eventSpaces';

test('eventSpaces exports complete factual content for all new sections', () => {
  assert.equal(STRUCTURE_SERVICES.length, 6);
  assert.equal(EVENT_FORMAT_CATEGORIES.length, 7);
  assert.equal(CONTRACTING_STEPS.length, 3);
  assert.equal(MODULAR_SPACES.length, 3);

  // Ensure copy does not fabricate unconfirmed technical services
  const combinedText = [
    ...STRUCTURE_SERVICES.map((s) => `${s.title} ${s.description}`),
    ...EVENT_FORMAT_CATEGORIES.map((c) => `${c.title} ${c.summary} ${c.setupNote}`),
    ...CONTRACTING_STEPS.map((s) => `${s.title} ${s.description}`),
  ]
    .join(' ')
    .toLowerCase();

  assert.equal(combinedText.includes('podcast'), false);
  assert.equal(combinedText.includes('hollyland'), false);
  assert.equal(combinedText.includes('equipe técnica própria'), false);
  assert.equal(combinedText.includes('transmissão ao vivo'), false);
});

test('getEventCategoryById and getModularSpaceById return matching item or safe first fallback', () => {
  const exec = getEventCategoryById('executivos');
  assert.equal(exec.number, '06');
  assert.equal(getEventCategoryById('inexistente').id, EVENT_FORMAT_CATEGORIES[0].id);

  const uShape = getModularSpaceById('montagem-u');
  assert.equal(uShape.label, 'Montagem flexível');
  assert.equal(getModularSpaceById('inexistente').id, MODULAR_SPACES[0].id);
});
