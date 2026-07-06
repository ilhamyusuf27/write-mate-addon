import test from 'node:test';
import assert from 'node:assert/strict';

import { isCloseTriggerClick, isMenuTriggerClick } from '../src/ui/FloatingButton.js';

function eventAt({ x, targetHasArrow = false, targetHasClose = false }) {
  return {
    clientX: x,
    target: {
      closest(selector) {
        if (targetHasClose && selector === '.writemate-close') return {};
        if (targetHasArrow && selector === '.writemate-arrow') return {};
        return null;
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

test('floating button detects explicit close trigger separately from menu trigger', () => {
  assert.equal(isCloseTriggerClick(eventAt({ x: 170, targetHasClose: true })), true);
  assert.equal(isCloseTriggerClick(eventAt({ x: 170 })), false);
});
