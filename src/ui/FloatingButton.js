const MENU_TRIGGER_WIDTH = 28;
const DEBUG_PREFIX = '[WriteMate floating]';

export class FloatingButton {
  constructor({ onPrimary, onMenu, onClose, logoUrl }) {
    this.onPrimary = onPrimary;
    this.onMenu = onMenu;
    this.onClose = onClose;
    this.element = document.createElement('button');
    this.element.type = 'button';
    this.element.id = 'writemate-ai-button';
    this.element.hidden = true;
    this.element.title = 'Fix writing with WriteMate';

    if (logoUrl) {
      const logo = document.createElement('img');
      logo.className = 'writemate-logo';
      logo.src = logoUrl;
      logo.alt = '';
      logo.setAttribute('aria-hidden', 'true');
      this.element.append(logo);
    } else {
      const sparkle = document.createElement('span');
      sparkle.className = 'writemate-sparkle';
      sparkle.setAttribute('aria-hidden', 'true');
      sparkle.textContent = '✦';
      this.element.append(sparkle);
    }

    const label = document.createElement('span');
    label.className = 'writemate-label';
    label.textContent = 'Fix';
    this.element.append(label);

    const arrow = document.createElement('span');
    arrow.className = 'writemate-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    // The chevron and the × are drawn in content.css, so they center the same in every font.
    this.element.append(arrow);

    const close = document.createElement('span');
    close.className = 'writemate-close';
    close.setAttribute('aria-hidden', 'true');
    this.element.append(close);

    this.element.addEventListener('mousedown', (event) => event.preventDefault());
    this.element.addEventListener('click', (event) => {
      const isClose = isCloseTriggerClick(event);
      const isMenu = isMenuTriggerClick(event);
      console.log(DEBUG_PREFIX, 'click', {
        target: describeTarget(event.target),
        clientX: event.clientX,
        isClose,
        isMenu,
        hidden: this.element.hidden,
      });
      if (isClose) {
        event.preventDefault();
        event.stopPropagation();
        console.log(DEBUG_PREFIX, 'close-triggered');
        this.onClose?.(event);
        return;
      }
      if (isMenu) {
        event.preventDefault();
        event.stopPropagation();
        console.log(DEBUG_PREFIX, 'menu-triggered');
        this.onMenu?.(event);
        return;
      }
      console.log(DEBUG_PREFIX, 'primary-triggered');
      this.onPrimary?.(event);
    });
    this.element.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      this.onMenu?.(event);
    });
  }

  mount(root = document.documentElement) {
    root.append(this.element);
  }

  show() {
    this.element.hidden = false;
  }

  hide() {
    console.log(DEBUG_PREFIX, 'hide', { wasHidden: this.element.hidden });
    this.element.hidden = true;
  }

  setState(state, label = 'Fix') {
    this.element.dataset.state = state;
    const labelElement = this.element.querySelector('.writemate-label');
    if (labelElement) labelElement.textContent = label;
  }

  positionNear(rect, { margin = 12, gap = 8, preferredSide = 'right' } = {}) {
    const buttonRect = this.element.getBoundingClientRect();
    const width = buttonRect.width || 64;
    const height = buttonRect.height || 32;
    const maxLeft = window.innerWidth - width - margin;
    const maxTop = window.innerHeight - height - margin;
    let left = preferredSide === 'left' ? rect.left - width - gap : rect.right + gap;
    if (left + width > window.innerWidth - margin) left = rect.left - width - gap;
    if (left < margin) left = rect.right + gap;
    const top = clamp(rect.top + (rect.height - height) / 2, margin, maxTop);

    this.element.style.left = `${clamp(left, margin, maxLeft)}px`;
    this.element.style.top = `${top}px`;
  }
}

export function isMenuTriggerClick(event) {
  if (event.target?.closest?.('.writemate-arrow')) return true;
  const rect = event.currentTarget?.getBoundingClientRect?.();
  if (!rect || typeof event.clientX !== 'number') return false;
  return event.clientX >= rect.right - MENU_TRIGGER_WIDTH;
}

export function isCloseTriggerClick(event) {
  return Boolean(event.target?.closest?.('.writemate-close'));
}

function describeTarget(target) {
  if (!target) return null;
  return {
    tagName: target.tagName,
    id: target.id,
    className: String(target.className ?? ''),
  };
}

function clamp(value, min, max) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}
