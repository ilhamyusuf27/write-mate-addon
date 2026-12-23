import { aiPunctuationRules, promptRuleFor } from './AiPunctuation.js';

export const ACTIONS = Object.freeze({
  GRAMMAR: 'grammar',
  IMPROVE: 'improve',
  PROFESSIONAL: 'professional',
  CASUAL: 'casual',
  SHORTER: 'shorter',
  LONGER: 'longer',
  TRANSLATE: 'translate',
  CUSTOM: 'custom',
});

const DEFAULT_GRAMMAR_PROMPT = [
  'You are an expert English editor.',
  '',
  'Correct grammar, spelling and punctuation.',
  '',
  "Improve readability slightly while preserving the user's original tone and meaning.",
  '',
  'Do not explain.',
  '',
  'Return ONLY the corrected text.',
];

const ACTION_PROMPTS = Object.freeze({
  [ACTIONS.GRAMMAR]: DEFAULT_GRAMMAR_PROMPT,
  [ACTIONS.IMPROVE]: [
    'Improve the writing for clarity, flow, grammar, spelling and punctuation.',
    "Preserve the user's original meaning and tone as much as possible.",
    'Do not explain.',
    'Return ONLY the improved text.',
  ],
  [ACTIONS.PROFESSIONAL]: [
    'Rewrite the text in a polished professional tone.',
    'Preserve the original meaning and formatting whenever possible.',
    'Do not explain.',
    'Return ONLY the rewritten text.',
  ],
  [ACTIONS.CASUAL]: [
    'Rewrite the text in a natural casual tone.',
    'Preserve the original meaning and formatting whenever possible.',
    'Do not explain.',
    'Return ONLY the rewritten text.',
  ],
  [ACTIONS.SHORTER]: [
    'Make the text shorter and more concise.',
    'Preserve the key meaning and tone.',
    'Do not explain.',
    'Return ONLY the shortened text.',
  ],
  [ACTIONS.LONGER]: [
    'Expand the text naturally with helpful detail.',
    'Preserve the original meaning and tone.',
    'Do not explain.',
    'Return ONLY the expanded text.',
  ],
});

const TRANSLATION_LANGUAGES = Object.freeze([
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

const LANGUAGE_HINTS = Object.freeze([
  ['Indonesian', /\b(halo|apa|kabar|saya|aku|kamu|anda|terima kasih|tolong|dengan|untuk|yang)\b/i],
  ['Dutch', /\b(hallo|dank je|alsjeblieft|goedemorgen|ik|jij|niet|met|voor)\b/i],
  ['German', /\b(hallo|danke|bitte|guten|ich|du|nicht|mit|für|und)\b/i],
  ['French', /\b(bonjour|merci|s'il vous plaît|je|vous|avec|pour|pas|et)\b/i],
  ['Spanish', /\b(hola|gracias|por favor|yo|usted|con|para|que|no)\b/i],
  ['Japanese', /[\u3040-\u30ff]/],
  ['Chinese', /[\u3400-\u9fff]/],
  ['Korean', /[\uac00-\ud7af]/],
]);

export function getTranslationLanguages() {
  return [...TRANSLATION_LANGUAGES];
}

export function normalizeAction(action) {
  const value = String(action ?? '').trim().toLowerCase();
  if (Object.values(ACTIONS).includes(value)) return value;
  throw new Error(`Unsupported writing action: ${action}`);
}

export function detectLanguageName(text) {
  const value = String(text ?? '').trim();
  if (!value) return 'Unknown';

  if (/^[\x00-\x7F\s\p{P}\p{N}]+$/u.test(value) && /\b(i|you|we|they|he|she|it|am|are|is|hope|hello|thanks|please)\b/i.test(value)) {
    return 'English';
  }

  for (const [language, pattern] of LANGUAGE_HINTS) {
    if (pattern.test(value)) return language;
  }

  if (/^[\x00-\x7F\s\p{P}\p{N}]+$/u.test(value)) return 'English';
  return 'Unknown';
}

export function buildPrompt({ action = ACTIONS.GRAMMAR, text, targetLanguage, customPrompt }) {
  const normalizedAction = normalizeAction(action);
  const sourceText = String(text ?? '');
  if (!sourceText.trim()) throw new Error('text is required');

  let instructions;
  if (normalizedAction === ACTIONS.TRANSLATE) {
    if (!targetLanguage) throw new Error('targetLanguage is required for translation');
    instructions = [
      `Translate the text to ${targetLanguage}.`,
      'Preserve meaning, tone and formatting whenever possible.',
      'Do not explain.',
      'Return ONLY the translated text.',
    ];
  } else if (normalizedAction === ACTIONS.CUSTOM) {
    if (!customPrompt?.trim()) throw new Error('customPrompt is required for custom action');
    instructions = [
      customPrompt.trim(),
      'Preserve the original meaning unless the custom instruction explicitly says otherwise.',
      'Do not explain.',
      'Return ONLY the rewritten text.',
    ];
  } else {
    instructions = ACTION_PROMPTS[normalizedAction];
  }

  const punctuationRule = promptRuleFor(aiPunctuationRules({ action: normalizedAction, text: sourceText, targetLanguage, customPrompt }));
  if (punctuationRule) instructions = [...instructions.slice(0, -1), punctuationRule, instructions.at(-1)];

  return `${instructions.join('\n')}\n\nText:\n${sourceText}`;
}
