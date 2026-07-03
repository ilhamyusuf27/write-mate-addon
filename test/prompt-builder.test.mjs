import test from 'node:test';
import assert from 'node:assert/strict';

import { ACTIONS, buildPrompt, getTranslationLanguages } from '../src/services/PromptBuilder.js';

test('default grammar prompt matches one-click correction workflow', () => {
  const prompt = buildPrompt({ action: ACTIONS.GRAMMAR, text: 'Hallo i am hapy.' });

  assert.match(prompt, /You are an expert English editor\./);
  assert.match(prompt, /Correct grammar, spelling and punctuation\./);
  assert.match(prompt, /Improve readability slightly while preserving the user's original tone and meaning\./);
  assert.match(prompt, /Do not explain\./);
  assert.match(prompt, /Return ONLY the corrected text\./);
  assert.match(prompt, /Hallo i am hapy\./);
});

test('translation prompt supports required language list and returns only translated text', () => {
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

  const prompt = buildPrompt({ action: ACTIONS.TRANSLATE, text: 'Hello', targetLanguage: 'Japanese' });
  assert.match(prompt, /Translate the text to Japanese\./);
  assert.match(prompt, /Return ONLY the translated text\./);
});
