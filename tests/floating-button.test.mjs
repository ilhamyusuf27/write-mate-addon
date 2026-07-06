import test from 'node:test';
import assert from 'node:assert/strict';

import { isMenuTriggerClick } from '../src/ui/FloatingButton.js';

function eventAt({ x, targetHasArrow = false }) {
  return {
    clientX: x,
    target: {
      closest(selector) {
        return targetHasArrow && selector === '.writemate-arrow' ? {} : null;
      },
    },
    currentTarget: {
      getBoundingClientRect() {
        return { left: 100, right: 180, width: 80 };
      },
    },
  };
}

test('floating button treats the right-side arrow hit area as menu trigger', () => {
  assert.equal(isMenuTriggerClick(eventAt({ x: 165 })), true);
  assert.equal(isMenuTriggerClick(eventAt({ x: 130 })), false);
  assert.equal(isMenuTriggerClick(eventAt({ x: 130, targetHasArrow: true })), true);
});
