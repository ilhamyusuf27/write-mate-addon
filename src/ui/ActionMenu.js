export class ActionMenu {
  constructor({ actions, onSelect, shouldIgnoreOutsideClick }) {
    this.actions = actions;
    this.onSelect = onSelect;
    this.shouldIgnoreOutsideClick = shouldIgnoreOutsideClick;
    this.element = document.createElement('div');
    this.element.id = 'writemate-action-menu';
    this.element.hidden = true;
    this.element.setAttribute('role', 'menu');
    this.element.addEventListener('mousedown', (event) => event.preventDefault());
    this.element.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      this.hide();
      this.onSelect?.(button.dataset.action);
    });
    document.addEventListener('mousedown', (event) => {
      if (this.shouldIgnoreOutsideClick?.(event.target)) return;
      if (!this.element.hidden && !this.element.contains(event.target)) this.hide();
    }, true);
  }

  mount(root = document.documentElement) {
    this.element.replaceChildren(...this.actions.map((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'menuitem');
      button.dataset.action = action.id;
      button.textContent = action.label;
      return button;
    }));
    root.append(this.element);
  }

  show(anchorRect, { margin = 12, gap = 8 } = {}) {
    this.element.hidden = false;
    const rect = this.element.getBoundingClientRect();
    let left = anchorRect.left;
    let top = anchorRect.bottom + gap;
    if (left + rect.width > window.innerWidth - margin) left = anchorRect.right - rect.width;
    if (top + rect.height > window.innerHeight - margin) top = anchorRect.top - rect.height - gap;
    this.element.style.left = `${clamp(left, margin, window.innerWidth - rect.width - margin)}px`;
    this.element.style.top = `${clamp(top, margin, window.innerHeight - rect.height - margin)}px`;
  }

  toggle(anchorRect, options) {
    if (this.isOpen()) {
      this.hide();
      return;
    }
    this.show(anchorRect, options);
  }

  isOpen() {
    return !this.element.hidden;
  }

  hide() {
    this.element.hidden = true;
  }
}

function clamp(value, min, max) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}
