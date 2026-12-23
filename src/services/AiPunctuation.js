// Semicolons and long dashes are a tell-tale sign of AI-written text. WriteMate asks the
// model not to use them and removes any that still come back, unless the user's own
// text already used them, or the output language punctuates differently.

const CJK_LANGUAGES = new Set(['Japanese', 'Chinese', 'Korean']);
const DASH_IN_SOURCE = /[—–]|\s--\s/;

export function aiPunctuationRules({ action, text = '', targetLanguage, customPrompt = '' } = {}) {
  if (action === 'translate' && CJK_LANGUAGES.has(targetLanguage)) return { semicolons: false, dashes: false };
  const prompt = String(customPrompt).toLowerCase();
  return {
    semicolons: !String(text).includes(';') && !prompt.includes('semicolon'),
    dashes: !DASH_IN_SOURCE.test(String(text)) && !prompt.includes('dash'),
  };
}

export function promptRuleFor(rules) {
  if (rules.semicolons && rules.dashes) return 'Do not use semicolons or em dashes. Use commas, periods or separate sentences instead.';
  if (rules.semicolons) return 'Do not use semicolons. Use commas, periods or separate sentences instead.';
  if (rules.dashes) return 'Do not use em dashes. Use commas, periods or separate sentences instead.';
  return null;
}

export function removeAiPunctuation(output, rules) {
  let result = String(output ?? '');

  if (rules.dashes) {
    result = result
      .replace(/^([ \t]*)[—–][ \t]*/gm, '$1- ') // dash used as a bullet
      .replace(/[ \t]*—[ \t]*/g, ', ') // em dash, spaced or not
      .replace(/[ \t]+(?:–|--)[ \t]+/g, ', '); // spaced en dash or double hyphen (keeps ranges like 2–3)
  }

  if (rules.semicolons) {
    result = result
      .replace(/;[ \t]+(\p{L})/gu, (_match, letter) => `. ${letter.toUpperCase()}`) // joined clauses
      .replace(/;[ \t]*$/gm, '.') // end of a line
      .replace(/;/g, ','); // anything left
  }

  if (rules.dashes || rules.semicolons) {
    result = result
      .replace(/,[ \t]*([.,!?:])/g, '$1') // ", ." left behind by a removed dash
      .replace(/^([ \t]*), /gm, '$1'); // line that started with a dash
  }

  return result;
}
