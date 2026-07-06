import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canAssistElement,
  canTranslateElement,
  getEditableKind,
  isSensitiveEditable,
  SUPPORTED_INPUT_TYPES,
} from '../src/content/editable.js';

function elementLike(tagName, attrs = {}) {
  const lowerAttrs = Object.fromEntries(
    Object.entries(attrs).map(([key, value]) => [key.toLowerCase(), value])
  );

  return {
    tagName: tagName.toUpperCase(),
    isContentEditable: Boolean(attrs.isContentEditable),
    type: attrs.type,
    readOnly: Boolean(attrs.readOnly),
    disabled: Boolean(attrs.disabled),
    getAttribute(name) {
      return lowerAttrs[name.toLowerCase()] ?? null;
    },
    closest(selector) {
      const role = lowerAttrs.role;
      if (selector === '[contenteditable="true"], [contenteditable="plaintext-only"]') {
        const contentEditable = lowerAttrs.contenteditable;
        return contentEditable === 'true' || contentEditable === 'plaintext-only' ? this : null;
      }
      if (selector === '[role="textbox"]') {
        return role === 'textbox' ? this : null;
      }
      return null;
    },
  };
}

test('supported input types follow PRD and default text input behavior', () => {
  assert.deepEqual(SUPPORTED_INPUT_TYPES, ['text', 'search', 'email', 'url', 'tel']);
  assert.equal(getEditableKind(elementLike('input', { type: 'text' })), 'input');
  assert.equal(getEditableKind(elementLike('input')), 'input');
  assert.equal(getEditableKind(elementLike('input', { type: 'password' })), null);
});

test('detects textarea, contenteditable, and rich text textbox roles', () => {
  assert.equal(getEditableKind(elementLike('textarea')), 'textarea');
  assert.equal(getEditableKind(elementLike('div', { contenteditable: 'true' })), 'contenteditable');
  assert.equal(getEditableKind(elementLike('div', { role: 'textbox' })), 'richtext');
});

test('does not assist disabled, readonly, hidden, password, OTP, or credit card fields', () => {
  assert.equal(canAssistElement(elementLike('textarea', { disabled: true })), false);
  assert.equal(canAssistElement(elementLike('textarea', { readOnly: true })), false);
  assert.equal(canAssistElement(elementLike('input', { type: 'hidden' })), false);
  assert.equal(canAssistElement(elementLike('input', { type: 'password' })), false);
  assert.equal(canAssistElement(elementLike('input', { autocomplete: 'one-time-code' })), false);
  assert.equal(canAssistElement(elementLike('input', { name: 'card-number' })), false);
});

test('sensitive field detection uses common privacy attributes', () => {
  assert.equal(isSensitiveEditable(elementLike('input', { id: 'otp' })), true);
  assert.equal(isSensitiveEditable(elementLike('input', { 'aria-label': 'Credit card' })), true);
  assert.equal(isSensitiveEditable(elementLike('input', { autocomplete: 'cc-number' })), true);
  assert.equal(isSensitiveEditable(elementLike('textarea', { placeholder: 'Write a reply' })), false);
});

test('translation is blocked on email and password inputs', () => {
  assert.equal(canAssistElement(elementLike('input', { type: 'email' })), true);
  assert.equal(canTranslateElement(elementLike('input', { type: 'email' })), false);
  assert.equal(canTranslateElement(elementLike('input', { type: 'password' })), false);
  assert.equal(canTranslateElement(elementLike('textarea')), true);
});
