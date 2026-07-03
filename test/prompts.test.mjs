import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTIONS,
  buildPrompt,
  detectLanguageName,
  getTranslationLanguages,
  normalizeAction,
} from '../src/shared/prompts.js';

test('normalizes known actions and rejects unknown actions', () => {
  assert.equal(normalizeAction('grammar'), ACTIONS.GRAMMAR);
  assert.equal(normalizeAction('professional'), ACTIONS.PROFESSIONAL);
  assert.throws(() => normalizeAction('pirate'), /Unsupported writing action/);
});

test('buildPrompt returns one-click grammar correction instruction with source text', () => {
  const prompt = buildPrompt({ action: 'grammar', text: 'Hello wrld' });

  assert.match(prompt, /You are an expert English editor\./);
  assert.match(prompt, /Correct grammar, spelling and punctuation\./);
  assert.match(prompt, /Improve readability slightly while preserving the user's original tone and meaning\./);
  assert.match(prompt, /Do not explain\./);
  assert.match(prompt, /Return ONLY the corrected text\./);
  assert.match(prompt, /Hello wrld/);
});

test('buildPrompt requires a target language for translation', () => {
  assert.throws(
    () => buildPrompt({ action: 'translate', text: 'Hello' }),
    /targetLanguage is required/
  );

  const prompt = buildPrompt({ action: 'translate', text: 'Hello', targetLanguage: 'Dutch' });
  assert.match(prompt, /Translate the text to Dutch\./);
  assert.match(prompt, /Return ONLY the translated text\./);
});

test('detectLanguageName distinguishes Indonesian and English for common examples', () => {
  assert.equal(detectLanguageName('Halo apa kabar'), 'Indonesian');
  assert.equal(detectLanguageName('Hallo i hope you are oke'), 'English');
  assert.equal(detectLanguageName(''), 'Unknown');
});

test('translation languages include all requested languages in UX order', () => {
  assert.deepEqual(getTranslationLanguages(), [
    'English',
    'Indonesian',
    'Dutch',
    'German',
    'French',
    'Spanish',
    'Japanese',
    'Chinese',
    'Korean',
  ]);
});
