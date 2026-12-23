import test from 'node:test';
import assert from 'node:assert/strict';

import { aiPunctuationRules, removeAiPunctuation } from '../src/services/AiPunctuation.js';
import { buildPrompt } from '../src/services/PromptBuilder.js';
import { generateText } from '../src/services/AIService.js';

const BOTH = { semicolons: true, dashes: true };

test('semicolons joining clauses become full stops with a capital letter', () => {
  assert.equal(
    removeAiPunctuation('I completed the page yesterday; however, a few issues remain.', BOTH),
    'I completed the page yesterday. However, a few issues remain.',
  );
  assert.equal(removeAiPunctuation('Done;\nNext line', BOTH), 'Done.\nNext line');
  assert.equal(removeAiPunctuation('Version 2;3', BOTH), 'Version 2,3');
});

test('em dashes become commas, spaced or not', () => {
  assert.equal(removeAiPunctuation('The fix is simple — restart the server.', BOTH), 'The fix is simple, restart the server.');
  assert.equal(removeAiPunctuation('The fix—restart the server—worked.', BOTH), 'The fix, restart the server, worked.');
  assert.equal(removeAiPunctuation('It works — mostly.', BOTH), 'It works, mostly.');
  assert.equal(removeAiPunctuation('Ends with a dash —.', BOTH), 'Ends with a dash.');
});

test('spaced en dashes and double hyphens are treated as dashes, ranges are kept', () => {
  assert.equal(removeAiPunctuation('Two options – both fine.', BOTH), 'Two options, both fine.');
  assert.equal(removeAiPunctuation('Quick note -- read this.', BOTH), 'Quick note, read this.');
  assert.equal(removeAiPunctuation('Open 9–5, pages 10-12.', BOTH), 'Open 9–5, pages 10-12.');
});

test('dash bullets become hyphen bullets and line breaks are kept', () => {
  assert.equal(removeAiPunctuation('Tasks:\n— Fix bugs\n— Ship it', BOTH), 'Tasks:\n- Fix bugs\n- Ship it');
  assert.equal(removeAiPunctuation('Line one\n\n  indented line', BOTH), 'Line one\n\n  indented line');
});

test('rules respect punctuation the user already wrote', () => {
  assert.deepEqual(aiPunctuationRules({ action: 'grammar', text: 'plain text' }), BOTH);
  assert.deepEqual(aiPunctuationRules({ action: 'grammar', text: 'mine; really' }), { semicolons: false, dashes: true });
  assert.deepEqual(aiPunctuationRules({ action: 'grammar', text: 'my — dash' }), { semicolons: true, dashes: false });
  assert.equal(removeAiPunctuation('Keep this; please', { semicolons: false, dashes: true }), 'Keep this; please');
});

test('rules are off for CJK translations and custom prompts that ask for them', () => {
  assert.deepEqual(aiPunctuationRules({ action: 'translate', text: 'Hi', targetLanguage: 'Chinese' }), { semicolons: false, dashes: false });
  assert.deepEqual(aiPunctuationRules({ action: 'translate', text: 'Hi', targetLanguage: 'Dutch' }), BOTH);
  assert.deepEqual(aiPunctuationRules({ action: 'custom', text: 'Hi', customPrompt: 'Use semicolons between items' }), { semicolons: false, dashes: true });
});

test('prompts ask the model to avoid semicolons and em dashes only when the rules apply', () => {
  const prompt = buildPrompt({ action: 'grammar', text: 'hello wrld' });
  assert.match(prompt, /Do not use semicolons or em dashes\./);
  assert.match(prompt, /Do not use semicolons or em dashes\.[^]*Return ONLY the corrected text\./);
  assert.doesNotMatch(buildPrompt({ action: 'translate', text: 'Hello', targetLanguage: 'Japanese' }), /semicolons/);
  assert.match(buildPrompt({ action: 'grammar', text: 'a; b' }), /Do not use em dashes\./);
});

test('generateText cleans the provider output end to end', async () => {
  const settings = { provider: 'openrouter', openRouterToken: 'k' };
  const fetchImpl = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Hello team — I finished the page; however, bugs remain.' } }] }),
  });
  const result = await generateText({ action: 'professional', text: 'hi team i finish page but bug', settings }, { fetchImpl });
  assert.equal(result, 'Hello team, I finished the page. However, bugs remain.');
});
