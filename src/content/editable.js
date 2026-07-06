export const SUPPORTED_INPUT_TYPES = Object.freeze(['text', 'search', 'email', 'url', 'tel']);

const SENSITIVE_TYPE_PATTERN = /^(password|hidden)$/i;
const SENSITIVE_TEXT_PATTERN = /\b(password|passcode|pin|otp|one[-_\s]?time|2fa|mfa|verification\s?code|credit[-_\s]?card|card[-_\s]?number|cc-?number|cvv|cvc|security\s?code|iban|routing|ssn|social\s?security)\b/i;

function attr(element, name) {
  return element?.getAttribute?.(name) ?? '';
}

function combinedPrivacyText(element) {
  return [
    attr(element, 'name'),
    attr(element, 'id'),
    attr(element, 'autocomplete'),
    attr(element, 'aria-label'),
    attr(element, 'placeholder'),
    attr(element, 'data-testid'),
  ].join(' ');
}

export function isSensitiveEditable(element) {
  if (!element) return true;
  const type = String(element.type ?? attr(element, 'type') ?? '').toLowerCase();
  if (SENSITIVE_TYPE_PATTERN.test(type)) return true;
  return SENSITIVE_TEXT_PATTERN.test(combinedPrivacyText(element));
}

export function getEditableKind(element) {
  if (!element) return null;
  const tagName = String(element.tagName ?? '').toLowerCase();

  if (tagName === 'textarea') return 'textarea';

  if (tagName === 'input') {
    const type = String(element.type || attr(element, 'type') || 'text').toLowerCase();
    return SUPPORTED_INPUT_TYPES.includes(type) ? 'input' : null;
  }

  if (element.isContentEditable || element.closest?.('[contenteditable="true"], [contenteditable="plaintext-only"]')) {
    return 'contenteditable';
  }

  if (element.closest?.('[role="textbox"]')) {
    return 'richtext';
  }

  return null;
}

export function canAssistElement(element) {
  if (!element) return false;
  if (element.isConnected === false) return false;
  if (element.disabled || element.readOnly) return false;
  if (!getEditableKind(element)) return false;
  if (isSensitiveEditable(element)) return false;
  return true;
}

export function canTranslateElement(element) {
  if (!canAssistElement(element)) return false;
  const tagName = String(element.tagName ?? '').toLowerCase();
  const type = String(element.type ?? attr(element, 'type') ?? '').toLowerCase();
  if (tagName === 'input' && type === 'email') return false;
  return true;
}

export function getEditableText(element) {
  const kind = getEditableKind(element);
  if (!kind) return '';
  if (kind === 'input' || kind === 'textarea') {
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const value = String(element.value ?? '');
    if (Number.isInteger(start) && Number.isInteger(end) && end > start) {
      return value.slice(start, end);
    }
    return value;
  }
  return String(element.innerText ?? element.textContent ?? '');
}

export function replaceEditableText(element, replacement) {
  const kind = getEditableKind(element);
  if (!kind) return false;

  element.focus?.();

  if (kind === 'input' || kind === 'textarea') {
    const value = String(element.value ?? '');
    const start = Number.isInteger(element.selectionStart) ? element.selectionStart : 0;
    const end = Number.isInteger(element.selectionEnd) ? element.selectionEnd : value.length;
    const replaceSelection = end > start;

    if (typeof element.setRangeText === 'function') {
      element.setRangeText(String(replacement), replaceSelection ? start : 0, replaceSelection ? end : value.length, 'end');
    } else {
      element.value = replaceSelection
        ? value.slice(0, start) + replacement + value.slice(end)
        : String(replacement);
    }
    element.dispatchEvent?.(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText', data: String(replacement) }));
    element.dispatchEvent?.(new Event('change', { bubbles: true }));
    return true;
  }

  const selection = globalThis.getSelection?.();
  if (selection && document.createRange) {
    const range = document.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  if (document.execCommand?.('insertText', false, String(replacement))) {
    element.dispatchEvent?.(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText', data: String(replacement) }));
    return true;
  }

  element.textContent = String(replacement);
  element.dispatchEvent?.(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText', data: String(replacement) }));
  return true;
}
