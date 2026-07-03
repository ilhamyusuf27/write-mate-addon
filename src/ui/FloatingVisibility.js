const WRITEMATE_UI_SELECTOR = '#writemate-ai-button, #writemate-action-menu, #writemate-dialog';

export function isWriteMateUiTarget(target) {
  return Boolean(target?.closest?.(WRITEMATE_UI_SELECTOR));
}

export function shouldHideFloatingUi({ target, editable }) {
  if (isWriteMateUiTarget(target)) return false;
  return !target || !editable?.canAssistElement(target);
}
