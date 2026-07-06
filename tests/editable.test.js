import test from 'node:test';
import assert from 'node:assert/strict';

import { canAssistElement } from '../src/content/editable.js';

function inputElement(overrides = {}) {
  return {
    tagName: 'INPUT',
    type: 'text',
    disabled: false,
    readOnly: false,
    isConnected: true,
    getAttribute: () => '',
    ...overrides,
  };
}

test('canAssistElement rejects detached editable elements', () => {
  const element = inputElement({ isConnected: false });

  assert.equal(canAssistElement(element), false);
});

test('canAssistElement accepts connected text inputs', () => {
  const element = inputElement();

  assert.equal(canAssistElement(element), true);
});
