import test from 'node:test';
import assert from 'node:assert/strict';

import { createFloatingDismissalTracker } from '../src/ui/FloatingDismissal.js';

test('dismissed focused editor stays suppressed until another editor is focused', () => {
  const tracker = createFloatingDismissalTracker();
  const editor = { id: 'clickup-editor' };
  const otherEditor = { id: 'other-editor' };

  tracker.dismiss(editor);

  assert.equal(tracker.shouldSuppress(editor), true);
  assert.equal(tracker.shouldSuppress(otherEditor), false);

  tracker.clearIfDifferent(otherEditor);

  assert.equal(tracker.shouldSuppress(editor), false);
});

test('dismissal tracker ignores empty elements', () => {
  const tracker = createFloatingDismissalTracker();

  tracker.dismiss(null);

  assert.equal(tracker.shouldSuppress(null), false);
});
