import test from 'node:test';
import assert from 'node:assert/strict';

import { closePopup, createCloseButton } from '../src/ui/Popup.js';

function withFakeDocument(callback) {
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement(tagName) {
      const listeners = new Map();
      return {
        tagName: tagName.toUpperCase(),
        attributes: new Map(),
        dataset: {},
        textContent: '',
        type: '',
        className: '',
        setAttribute(name, value) {
          this.attributes.set(name, value);
        },
        getAttribute(name) {
          return this.attributes.get(name);
        },
        addEventListener(type, listener) {
          listeners.set(type, listener);
        },
        click() {
          listeners.get('click')?.({ preventDefault() {} });
        },
      };
    },
  };

  try {
    callback();
  } finally {
    globalThis.document = originalDocument;
  }
}

test('createCloseButton renders accessible button and closes popup on click', () => {
  withFakeDocument(() => {
    let closed = false;

    const button = createCloseButton(() => {
      closed = true;
    });

    assert.equal(button.type, 'button');
    assert.equal(button.className, 'popup-close');
    assert.equal(button.getAttribute('aria-label'), 'Close popup');
    assert.equal(button.textContent, '×');

    button.click();

    assert.equal(closed, true);
  });
});

test('closePopup delegates to the browser popup window close API', () => {
  const originalWindow = globalThis.window;
  let closed = false;
  globalThis.window = {
    close() {
      closed = true;
    },
  };

  try {
    closePopup();
  } finally {
    globalThis.window = originalWindow;
  }

  assert.equal(closed, true);
});
