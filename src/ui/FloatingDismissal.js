export function createFloatingDismissalTracker() {
  let dismissedElement = null;

  return {
    dismiss(element) {
      dismissedElement = element || null;
    },

    shouldSuppress(element) {
      return Boolean(element && dismissedElement === element);
    },

    clearIfDifferent(element) {
      if (element && dismissedElement && dismissedElement !== element) {
        dismissedElement = null;
      }
    },

    clear() {
      dismissedElement = null;
    },
  };
}
