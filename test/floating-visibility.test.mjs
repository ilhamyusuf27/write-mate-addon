import test from 'node:test';
import assert from 'node:assert/strict';

import { shouldHideFloatingUi } from '../src/ui/FloatingVisibility.js';

function target({ writeMate = false, editable = false } = {}) {
  return {
    closest(selector) {
      if (writeMate && selector === '#writemate-ai-button, #writemate-action-menu, #writemate-dialog') return {};
      return null;
    },
    editable,
  };
}

const editableApi = {
  canAssistElement(element) {
    return Boolean(element?.editable);
  },
};

test('floating UI hides when focus or pointer moves outside editable and WriteMate UI', () => {
  assert.equal(shouldHideFloatingUi({ target: null, editable: editableApi }), true);
  assert.equal(shouldHideFloatingUi({ target: target(), editable: editableApi }), true);
  assert.equal(shouldHideFloatingUi({ target: target({ editable: true }), editable: editableApi }), false);
  assert.equal(shouldHideFloatingUi({ target: target({ writeMate: true }), editable: editableApi }), false);
});
