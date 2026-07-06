import * as editable from './editable.js';
import * as promptBuilder from '../services/PromptBuilder.js';
import { FloatingButton } from '../ui/FloatingButton.js';
import { ActionMenu } from '../ui/ActionMenu.js';
import * as floatingVisibility from '../ui/FloatingVisibility.js';
import { createFloatingDismissalTracker } from '../ui/FloatingDismissal.js';

const runtimeApi = globalThis.browser ?? globalThis.chrome;

const VIEWPORT_MARGIN = 12;
const UI_GAP = 8;
const CLICK_DEBOUNCE_MS = 500;
const ROUTE_CHECK_INTERVAL_MS = 250;
const DEBUG_PREFIX = '[WriteMate floating]';

let activeElement = null;
let floatingButton;
let actionMenu;
let settings = { enabled: true, showFloatingButton: true, buttonPosition: 'right', defaultAction: 'grammar', defaultTranslationLanguage: 'English' };
let currentRequestId = null;
let isRunning = false;
let lastClickAt = 0;
let lastLocationHref = location.href;
const floatingDismissal = createFloatingDismissalTracker();

initialize();

function initialize() {
  floatingButton = new FloatingButton({
    onPrimary: () => runPrimaryAction(),
    onMenu: () => toggleActionMenu(),
    onClose: () => {
      console.log(DEBUG_PREFIX, 'onClose-callback');
      floatingDismissal.dismiss(activeElement);
      hideFloatingUi('close-button');
    },
    logoUrl: runtimeApi.runtime.getURL('icons/logo.png'),
  });
  floatingButton.mount();

  actionMenu = new ActionMenu({
    actions: [
      { id: promptBuilder.ACTIONS.GRAMMAR, label: 'Grammar Fix' },
      { id: promptBuilder.ACTIONS.IMPROVE, label: 'Improve Writing' },
      { id: promptBuilder.ACTIONS.PROFESSIONAL, label: 'Professional' },
      { id: promptBuilder.ACTIONS.CASUAL, label: 'Casual' },
      { id: promptBuilder.ACTIONS.SHORTER, label: 'Shorter' },
      { id: promptBuilder.ACTIONS.LONGER, label: 'Longer' },
      { id: promptBuilder.ACTIONS.TRANSLATE, label: 'Translate…' },
      { id: promptBuilder.ACTIONS.CUSTOM, label: 'Custom Prompt…' },
    ],
    onSelect: (action) => handleSecondaryAction(action),
    shouldIgnoreOutsideClick: (target) => Boolean(target?.closest?.('#writemate-ai-button')),
  });
  actionMenu.mount();

  refreshSettings();
  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('popstate', hideFloatingUi);
  window.addEventListener('hashchange', hideFloatingUi);
  window.addEventListener('scroll', positionActiveUi, true);
  window.addEventListener('resize', positionActiveUi);
  observeActiveElementRemoval();
  setInterval(hideFloatingUiAfterLocationChange, ROUTE_CHECK_INTERVAL_MS);
}

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    runtimeApi.runtime.sendMessage(message, (response) => {
      const lastError = runtimeApi.runtime.lastError;
      if (lastError) return reject(new Error(lastError.message));
      if (!response?.ok) return reject(new Error(response?.error || 'WriteMate request failed.'));
      resolve(response.result);
    });
  });
}

async function refreshSettings() {
  try {
    settings = await sendMessage({ type: 'WRITEMATE_GET_SETTINGS' });
    positionActiveUi();
  } catch {
    // Keep optimistic defaults so the button remains fast and non-blocking.
  }
}

function onFocusIn(event) {
  if (isWriteMateUi(event.target)) return;
  if (!editable?.canAssistElement(event.target)) return;
  if (floatingDismissal.shouldSuppress(event.target)) {
    console.log(DEBUG_PREFIX, 'focusin-suppressed-after-close', { target: describeTarget(event.target) });
    activeElement = event.target;
    return;
  }
  floatingDismissal.clearIfDifferent(event.target);
  activeElement = event.target;
  if (!shouldShowForCurrentPage()) return;
  positionActiveUi();
  floatingButton.show();
}

function onFocusOut(event) {
  if (event.relatedTarget && !floatingVisibility.shouldHideFloatingUi({ target: event.relatedTarget, editable })) return;
  setTimeout(() => {
    if (floatingVisibility.shouldHideFloatingUi({ target: document.activeElement, editable })) hideFloatingUi();
  }, 150);
}

function onPointerDown(event) {
  if (floatingVisibility.shouldHideFloatingUi({ target: event.target, editable })) hideFloatingUi('outside-pointer');
}

function hideFloatingUi(reason = 'unspecified') {
  console.log(DEBUG_PREFIX, 'hideFloatingUi', {
    reason,
    activeElement: describeTarget(activeElement),
    buttonHiddenBefore: floatingButton?.element?.hidden,
  });
  activeElement = null;
  floatingButton.hide();
  actionMenu.hide();
  document.getElementById('writemate-dialog')?.remove();
  console.log(DEBUG_PREFIX, 'hideFloatingUi-complete', {
    reason,
    buttonHiddenAfter: floatingButton?.element?.hidden,
  });
}

function observeActiveElementRemoval() {
  const observer = new MutationObserver(() => {
    if (activeElement && !editable?.canAssistElement(activeElement)) hideFloatingUi();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function hideFloatingUiAfterLocationChange() {
  if (location.href === lastLocationHref) return;
  lastLocationHref = location.href;
  hideFloatingUi();
}

function onKeyDown(event) {
  if (event.altKey && event.key === 'Enter' && activeElement && editable?.canAssistElement(activeElement)) {
    event.preventDefault();
    runAction(promptBuilder.ACTIONS.GRAMMAR);
  }
}

function shouldShowForCurrentPage() {
  if (!settings.enabled || !settings.showFloatingButton) return false;
  const host = location.hostname.replace(/^www\./, '');
  return !(settings.ignoredWebsites ?? []).some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function positionActiveUi() {
  if (!activeElement || !editable?.canAssistElement(activeElement) || !floatingButton) {
    hideFloatingUi();
    return;
  }
  floatingButton.positionNear(activeElement.getBoundingClientRect(), {
    margin: VIEWPORT_MARGIN,
    gap: UI_GAP,
    preferredSide: settings.buttonPosition || 'right',
  });
}

function runPrimaryAction() {
  if (actionMenu?.isOpen()) {
    actionMenu.hide();
    return;
  }
  runAction(promptBuilder.ACTIONS.GRAMMAR);
}

function toggleActionMenu() {
  if (!activeElement || !editable?.canAssistElement(activeElement)) return;
  actionMenu.toggle(floatingButton.element.getBoundingClientRect(), { margin: VIEWPORT_MARGIN, gap: UI_GAP });
}

async function handleSecondaryAction(action) {
  if (action === promptBuilder.ACTIONS.TRANSLATE) {
    if (!editable?.canTranslateElement(activeElement)) {
      showButtonResult('idle', 'No translate');
      return;
    }
    showTranslateDialog();
    return;
  }
  if (action === promptBuilder.ACTIONS.CUSTOM) {
    showCustomPromptDialog();
    return;
  }
  await runAction(action);
}

async function runAction(action, extra = {}) {
  const now = Date.now();
  if (isRunning || now - lastClickAt < CLICK_DEBOUNCE_MS) return;
  lastClickAt = now;
  if (!activeElement || !editable?.canAssistElement(activeElement)) return;
  if (action === promptBuilder.ACTIONS.TRANSLATE && !editable?.canTranslateElement(activeElement)) {
    showButtonResult('idle', 'No translate');
    return;
  }

  const text = editable.getEditableText(activeElement);
  if (!text.trim()) {
    showButtonResult('idle', 'Empty');
    return;
  }

  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  if (currentRequestId) sendMessage({ type: 'WRITEMATE_CANCEL', requestId: currentRequestId }).catch(() => {});
  currentRequestId = requestId;
  isRunning = true;
  showButtonResult('loading', 'Fixing…');

  try {
    const result = await sendMessage({
      type: 'WRITEMATE_REWRITE',
      requestId,
      action,
      text,
      targetLanguage: extra.targetLanguage,
      customPrompt: extra.customPrompt,
    });
    if (currentRequestId !== requestId) return;
    editable.replaceEditableText(activeElement, result.suggestion);
    showButtonResult('success', '✓ Fixed');
  } catch (error) {
    if (currentRequestId === requestId) showButtonResult('error', error.message || 'Error');
  } finally {
    if (currentRequestId === requestId) currentRequestId = null;
    isRunning = false;
  }
}

function showButtonResult(state, label) {
  floatingButton.setState(state, label);
  if (state === 'success' || state === 'error' || state === 'idle') {
    setTimeout(() => floatingButton?.setState('idle', 'Fix'), 1400);
  }
}

function showTranslateDialog() {
  const languages = promptBuilder.getTranslationLanguages();
  const select = document.createElement('select');
  select.dataset.dialogInput = '';
  for (const language of languages) {
    const option = document.createElement('option');
    option.value = language;
    option.textContent = language;
    option.selected = language === settings.defaultTranslationLanguage;
    select.append(option);
  }
  showMiniDialog({
    title: 'Translate to:',
    input: select,
    submitLabel: 'Translate',
    onSubmit: (dialog) => runAction(promptBuilder.ACTIONS.TRANSLATE, { targetLanguage: dialog.querySelector('[data-dialog-input]').value }),
  });
}

function showCustomPromptDialog() {
  const input = document.createElement('input');
  input.dataset.dialogInput = '';
  input.type = 'text';
  input.placeholder = 'Rewrite this more clearly';
  showMiniDialog({
    title: 'Prompt:',
    input,
    submitLabel: 'Run',
    onSubmit: (dialog) => runAction(promptBuilder.ACTIONS.CUSTOM, { customPrompt: dialog.querySelector('[data-dialog-input]').value }),
  });
}

function showMiniDialog({ title, input, submitLabel, onSubmit }) {
  document.getElementById('writemate-dialog')?.remove();
  const dialog = document.createElement('form');
  dialog.id = 'writemate-dialog';
  const label = document.createElement('label');
  label.append(document.createTextNode(title), input);
  const actions = document.createElement('div');
  actions.className = 'writemate-dialog-actions';
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = submitLabel;
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.dataset.close = '';
  cancel.textContent = 'Cancel';
  actions.append(submit, cancel);
  dialog.append(label, actions);
  dialog.addEventListener('mousedown', (event) => event.stopPropagation());
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) dialog.remove();
  });
  dialog.addEventListener('submit', async (event) => {
    event.preventDefault();
    await onSubmit(dialog);
    dialog.remove();
  });
  document.documentElement.append(dialog);
  positionDialog(dialog, floatingButton.element.getBoundingClientRect());
  dialog.querySelector('[data-dialog-input]')?.focus();
}

function positionDialog(dialog, anchorRect) {
  const rect = dialog.getBoundingClientRect();
  let left = anchorRect.left;
  let top = anchorRect.bottom + UI_GAP;
  if (left + rect.width > window.innerWidth - VIEWPORT_MARGIN) left = anchorRect.right - rect.width;
  if (top + rect.height > window.innerHeight - VIEWPORT_MARGIN) top = anchorRect.top - rect.height - UI_GAP;
  dialog.style.left = `${clamp(left, VIEWPORT_MARGIN, window.innerWidth - rect.width - VIEWPORT_MARGIN)}px`;
  dialog.style.top = `${clamp(top, VIEWPORT_MARGIN, window.innerHeight - rect.height - VIEWPORT_MARGIN)}px`;
}

function isWriteMateUi(target) {
  return floatingVisibility?.isWriteMateUiTarget(target) ?? false;
}

function describeTarget(target) {
  if (!target) return null;
  return {
    tagName: target.tagName,
    id: target.id,
    className: String(target.className ?? ''),
    isConnected: target.isConnected,
  };
}

function clamp(value, min, max) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}
