(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/content/editable.js
  var editable_exports = {};
  __export(editable_exports, {
    SUPPORTED_INPUT_TYPES: () => SUPPORTED_INPUT_TYPES,
    canAssistElement: () => canAssistElement,
    canTranslateElement: () => canTranslateElement,
    getEditableKind: () => getEditableKind,
    getEditableText: () => getEditableText,
    isSensitiveEditable: () => isSensitiveEditable,
    replaceEditableText: () => replaceEditableText
  });
  var SUPPORTED_INPUT_TYPES = Object.freeze(["text", "search", "email", "url", "tel"]);
  var SENSITIVE_TYPE_PATTERN = /^(password|hidden)$/i;
  var SENSITIVE_TEXT_PATTERN = /\b(password|passcode|pin|otp|one[-_\s]?time|2fa|mfa|verification\s?code|credit[-_\s]?card|card[-_\s]?number|cc-?number|cvv|cvc|security\s?code|iban|routing|ssn|social\s?security)\b/i;
  function attr(element, name) {
    return element?.getAttribute?.(name) ?? "";
  }
  function combinedPrivacyText(element) {
    return [
      attr(element, "name"),
      attr(element, "id"),
      attr(element, "autocomplete"),
      attr(element, "aria-label"),
      attr(element, "placeholder"),
      attr(element, "data-testid")
    ].join(" ");
  }
  function isSensitiveEditable(element) {
    if (!element) return true;
    const type = String(element.type ?? attr(element, "type") ?? "").toLowerCase();
    if (SENSITIVE_TYPE_PATTERN.test(type)) return true;
    return SENSITIVE_TEXT_PATTERN.test(combinedPrivacyText(element));
  }
  function getEditableKind(element) {
    if (!element) return null;
    const tagName = String(element.tagName ?? "").toLowerCase();
    if (tagName === "textarea") return "textarea";
    if (tagName === "input") {
      const type = String(element.type || attr(element, "type") || "text").toLowerCase();
      return SUPPORTED_INPUT_TYPES.includes(type) ? "input" : null;
    }
    if (element.isContentEditable || element.closest?.('[contenteditable="true"], [contenteditable="plaintext-only"]')) {
      return "contenteditable";
    }
    if (element.closest?.('[role="textbox"]')) {
      return "richtext";
    }
    return null;
  }
  function canAssistElement(element) {
    if (!element) return false;
    if (element.isConnected === false) return false;
    if (element.disabled || element.readOnly) return false;
    if (!getEditableKind(element)) return false;
    if (isSensitiveEditable(element)) return false;
    return true;
  }
  function canTranslateElement(element) {
    if (!canAssistElement(element)) return false;
    const tagName = String(element.tagName ?? "").toLowerCase();
    const type = String(element.type ?? attr(element, "type") ?? "").toLowerCase();
    if (tagName === "input" && type === "email") return false;
    return true;
  }
  function getEditableText(element) {
    const kind = getEditableKind(element);
    if (!kind) return "";
    if (kind === "input" || kind === "textarea") {
      const start = element.selectionStart;
      const end = element.selectionEnd;
      const value = String(element.value ?? "");
      if (Number.isInteger(start) && Number.isInteger(end) && end > start) {
        return value.slice(start, end);
      }
      return value;
    }
    return String(element.innerText ?? element.textContent ?? "");
  }
  function replaceEditableText(element, replacement) {
    const kind = getEditableKind(element);
    if (!kind) return false;
    element.focus?.();
    if (kind === "input" || kind === "textarea") {
      const value = String(element.value ?? "");
      const start = Number.isInteger(element.selectionStart) ? element.selectionStart : 0;
      const end = Number.isInteger(element.selectionEnd) ? element.selectionEnd : value.length;
      const replaceSelection = end > start;
      if (typeof element.setRangeText === "function") {
        element.setRangeText(String(replacement), replaceSelection ? start : 0, replaceSelection ? end : value.length, "end");
      } else {
        element.value = replaceSelection ? value.slice(0, start) + replacement + value.slice(end) : String(replacement);
      }
      element.dispatchEvent?.(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: String(replacement) }));
      element.dispatchEvent?.(new Event("change", { bubbles: true }));
      return true;
    }
    const selection = globalThis.getSelection?.();
    if (selection && document.createRange) {
      const range = document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    if (document.execCommand?.("insertText", false, String(replacement))) {
      element.dispatchEvent?.(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: String(replacement) }));
      return true;
    }
    element.textContent = String(replacement);
    element.dispatchEvent?.(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: String(replacement) }));
    return true;
  }

  // src/services/PromptBuilder.js
  var ACTIONS = Object.freeze({
    GRAMMAR: "grammar",
    IMPROVE: "improve",
    PROFESSIONAL: "professional",
    CASUAL: "casual",
    SHORTER: "shorter",
    LONGER: "longer",
    TRANSLATE: "translate",
    CUSTOM: "custom"
  });
  var DEFAULT_GRAMMAR_PROMPT = [
    "You are an expert English editor.",
    "",
    "Correct grammar, spelling and punctuation.",
    "",
    "Improve readability slightly while preserving the user's original tone and meaning.",
    "",
    "Do not explain.",
    "",
    "Return ONLY the corrected text."
  ];
  var ACTION_PROMPTS = Object.freeze({
    [ACTIONS.GRAMMAR]: DEFAULT_GRAMMAR_PROMPT,
    [ACTIONS.IMPROVE]: [
      "Improve the writing for clarity, flow, grammar, spelling and punctuation.",
      "Preserve the user's original meaning and tone as much as possible.",
      "Do not explain.",
      "Return ONLY the improved text."
    ],
    [ACTIONS.PROFESSIONAL]: [
      "Rewrite the text in a polished professional tone.",
      "Preserve the original meaning and formatting whenever possible.",
      "Do not explain.",
      "Return ONLY the rewritten text."
    ],
    [ACTIONS.CASUAL]: [
      "Rewrite the text in a natural casual tone.",
      "Preserve the original meaning and formatting whenever possible.",
      "Do not explain.",
      "Return ONLY the rewritten text."
    ],
    [ACTIONS.SHORTER]: [
      "Make the text shorter and more concise.",
      "Preserve the key meaning and tone.",
      "Do not explain.",
      "Return ONLY the shortened text."
    ],
    [ACTIONS.LONGER]: [
      "Expand the text naturally with helpful detail.",
      "Preserve the original meaning and tone.",
      "Do not explain.",
      "Return ONLY the expanded text."
    ]
  });
  var TRANSLATION_LANGUAGES = Object.freeze([
    "English",
    "Indonesian",
    "Dutch",
    "German",
    "French",
    "Spanish",
    "Japanese",
    "Chinese",
    "Korean"
  ]);
  var LANGUAGE_HINTS = Object.freeze([
    ["Indonesian", /\b(halo|apa|kabar|saya|aku|kamu|anda|terima kasih|tolong|dengan|untuk|yang)\b/i],
    ["Dutch", /\b(hallo|dank je|alsjeblieft|goedemorgen|ik|jij|niet|met|voor)\b/i],
    ["German", /\b(hallo|danke|bitte|guten|ich|du|nicht|mit|für|und)\b/i],
    ["French", /\b(bonjour|merci|s'il vous plaît|je|vous|avec|pour|pas|et)\b/i],
    ["Spanish", /\b(hola|gracias|por favor|yo|usted|con|para|que|no)\b/i],
    ["Japanese", /[\u3040-\u30ff]/],
    ["Chinese", /[\u3400-\u9fff]/],
    ["Korean", /[\uac00-\ud7af]/]
  ]);
  function getTranslationLanguages() {
    return [...TRANSLATION_LANGUAGES];
  }

  // src/ui/FloatingButton.js
  var MENU_TRIGGER_WIDTH = 28;
  var DEBUG_PREFIX = "[WriteMate floating]";
  var FloatingButton = class {
    constructor({ onPrimary, onMenu, onClose, logoUrl }) {
      this.onPrimary = onPrimary;
      this.onMenu = onMenu;
      this.onClose = onClose;
      this.element = document.createElement("button");
      this.element.type = "button";
      this.element.id = "writemate-ai-button";
      this.element.hidden = true;
      this.element.title = "Fix writing with WriteMate";
      if (logoUrl) {
        const logo = document.createElement("img");
        logo.className = "writemate-logo";
        logo.src = logoUrl;
        logo.alt = "";
        logo.setAttribute("aria-hidden", "true");
        this.element.append(logo);
      } else {
        const sparkle = document.createElement("span");
        sparkle.className = "writemate-sparkle";
        sparkle.setAttribute("aria-hidden", "true");
        sparkle.textContent = "\u2726";
        this.element.append(sparkle);
      }
      const label = document.createElement("span");
      label.className = "writemate-label";
      label.textContent = "Fix";
      this.element.append(label);
      const arrow = document.createElement("span");
      arrow.className = "writemate-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "\u2304";
      this.element.append(arrow);
      const close = document.createElement("span");
      close.className = "writemate-close";
      close.setAttribute("aria-hidden", "true");
      close.textContent = "\xD7";
      this.element.append(close);
      this.element.addEventListener("mousedown", (event) => event.preventDefault());
      this.element.addEventListener("click", (event) => {
        const isClose = isCloseTriggerClick(event);
        const isMenu = isMenuTriggerClick(event);
        console.log(DEBUG_PREFIX, "click", {
          target: describeTarget(event.target),
          clientX: event.clientX,
          isClose,
          isMenu,
          hidden: this.element.hidden
        });
        if (isClose) {
          event.preventDefault();
          event.stopPropagation();
          console.log(DEBUG_PREFIX, "close-triggered");
          this.onClose?.(event);
          return;
        }
        if (isMenu) {
          event.preventDefault();
          event.stopPropagation();
          console.log(DEBUG_PREFIX, "menu-triggered");
          this.onMenu?.(event);
          return;
        }
        console.log(DEBUG_PREFIX, "primary-triggered");
        this.onPrimary?.(event);
      });
      this.element.addEventListener("contextmenu", (event) => {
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
      console.log(DEBUG_PREFIX, "hide", { wasHidden: this.element.hidden });
      this.element.hidden = true;
    }
    setState(state, label = "Fix") {
      this.element.dataset.state = state;
      const labelElement = this.element.querySelector(".writemate-label");
      if (labelElement) labelElement.textContent = label;
    }
    positionNear(rect, { margin = 12, gap = 8, preferredSide = "right" } = {}) {
      const buttonRect = this.element.getBoundingClientRect();
      const width = buttonRect.width || 64;
      const height = buttonRect.height || 32;
      const maxLeft = window.innerWidth - width - margin;
      const maxTop = window.innerHeight - height - margin;
      let left = preferredSide === "left" ? rect.left - width - gap : rect.right + gap;
      if (left + width > window.innerWidth - margin) left = rect.left - width - gap;
      if (left < margin) left = rect.right + gap;
      const top = clamp(rect.top + (rect.height - height) / 2, margin, maxTop);
      this.element.style.left = `${clamp(left, margin, maxLeft)}px`;
      this.element.style.top = `${top}px`;
    }
  };
  function isMenuTriggerClick(event) {
    if (event.target?.closest?.(".writemate-arrow")) return true;
    const rect = event.currentTarget?.getBoundingClientRect?.();
    if (!rect || typeof event.clientX !== "number") return false;
    return event.clientX >= rect.right - MENU_TRIGGER_WIDTH;
  }
  function isCloseTriggerClick(event) {
    return Boolean(event.target?.closest?.(".writemate-close"));
  }
  function describeTarget(target) {
    if (!target) return null;
    return {
      tagName: target.tagName,
      id: target.id,
      className: String(target.className ?? "")
    };
  }
  function clamp(value, min, max) {
    if (max < min) return min;
    return Math.min(Math.max(value, min), max);
  }

  // src/ui/ActionMenu.js
  var ActionMenu = class {
    constructor({ actions, onSelect, shouldIgnoreOutsideClick }) {
      this.actions = actions;
      this.onSelect = onSelect;
      this.shouldIgnoreOutsideClick = shouldIgnoreOutsideClick;
      this.element = document.createElement("div");
      this.element.id = "writemate-action-menu";
      this.element.hidden = true;
      this.element.setAttribute("role", "menu");
      this.element.addEventListener("mousedown", (event) => event.preventDefault());
      this.element.addEventListener("click", (event) => {
        const button = event.target.closest("[data-action]");
        if (!button) return;
        this.hide();
        this.onSelect?.(button.dataset.action);
      });
      document.addEventListener("mousedown", (event) => {
        if (this.shouldIgnoreOutsideClick?.(event.target)) return;
        if (!this.element.hidden && !this.element.contains(event.target)) this.hide();
      }, true);
    }
    mount(root = document.documentElement) {
      this.element.replaceChildren(...this.actions.map((action) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "menuitem");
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
      this.element.style.left = `${clamp2(left, margin, window.innerWidth - rect.width - margin)}px`;
      this.element.style.top = `${clamp2(top, margin, window.innerHeight - rect.height - margin)}px`;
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
  };
  function clamp2(value, min, max) {
    if (max < min) return min;
    return Math.min(Math.max(value, min), max);
  }

  // src/ui/FloatingVisibility.js
  var FloatingVisibility_exports = {};
  __export(FloatingVisibility_exports, {
    isWriteMateUiTarget: () => isWriteMateUiTarget,
    shouldHideFloatingUi: () => shouldHideFloatingUi
  });
  var WRITEMATE_UI_SELECTOR = "#writemate-ai-button, #writemate-action-menu, #writemate-dialog";
  function isWriteMateUiTarget(target) {
    return Boolean(target?.closest?.(WRITEMATE_UI_SELECTOR));
  }
  function shouldHideFloatingUi({ target, editable }) {
    if (isWriteMateUiTarget(target)) return false;
    return !target || !editable?.canAssistElement(target);
  }

  // src/ui/FloatingDismissal.js
  function createFloatingDismissalTracker() {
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
      }
    };
  }

  // src/content/content-script.js
  var runtimeApi = globalThis.browser ?? globalThis.chrome;
  var VIEWPORT_MARGIN = 12;
  var UI_GAP = 8;
  var CLICK_DEBOUNCE_MS = 500;
  var ROUTE_CHECK_INTERVAL_MS = 250;
  var DEBUG_PREFIX2 = "[WriteMate floating]";
  var activeElement = null;
  var floatingButton;
  var actionMenu;
  var settings = { enabled: true, showFloatingButton: true, buttonPosition: "right", defaultAction: "grammar", defaultTranslationLanguage: "English" };
  var currentRequestId = null;
  var isRunning = false;
  var lastClickAt = 0;
  var lastLocationHref = location.href;
  var floatingDismissal = createFloatingDismissalTracker();
  initialize();
  function initialize() {
    floatingButton = new FloatingButton({
      onPrimary: () => runPrimaryAction(),
      onMenu: () => toggleActionMenu(),
      onClose: () => {
        console.log(DEBUG_PREFIX2, "onClose-callback");
        floatingDismissal.dismiss(activeElement);
        hideFloatingUi("close-button");
      },
      logoUrl: runtimeApi.runtime.getURL("icons/logo.png")
    });
    floatingButton.mount();
    actionMenu = new ActionMenu({
      actions: [
        { id: ACTIONS.GRAMMAR, label: "Grammar Fix" },
        { id: ACTIONS.IMPROVE, label: "Improve Writing" },
        { id: ACTIONS.PROFESSIONAL, label: "Professional" },
        { id: ACTIONS.CASUAL, label: "Casual" },
        { id: ACTIONS.SHORTER, label: "Shorter" },
        { id: ACTIONS.LONGER, label: "Longer" },
        { id: ACTIONS.TRANSLATE, label: "Translate\u2026" },
        { id: ACTIONS.CUSTOM, label: "Custom Prompt\u2026" }
      ],
      onSelect: (action) => handleSecondaryAction(action),
      shouldIgnoreOutsideClick: (target) => Boolean(target?.closest?.("#writemate-ai-button"))
    });
    actionMenu.mount();
    refreshSettings();
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", onFocusOut, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("popstate", hideFloatingUi);
    window.addEventListener("hashchange", hideFloatingUi);
    window.addEventListener("scroll", positionActiveUi, true);
    window.addEventListener("resize", positionActiveUi);
    observeActiveElementRemoval();
    setInterval(hideFloatingUiAfterLocationChange, ROUTE_CHECK_INTERVAL_MS);
  }
  function sendMessage(message) {
    return new Promise((resolve, reject) => {
      runtimeApi.runtime.sendMessage(message, (response) => {
        const lastError = runtimeApi.runtime.lastError;
        if (lastError) return reject(new Error(lastError.message));
        if (!response?.ok) return reject(new Error(response?.error || "WriteMate request failed."));
        resolve(response.result);
      });
    });
  }
  async function refreshSettings() {
    try {
      settings = await sendMessage({ type: "WRITEMATE_GET_SETTINGS" });
      positionActiveUi();
    } catch {
    }
  }
  function onFocusIn(event) {
    if (isWriteMateUi(event.target)) return;
    if (!editable_exports?.canAssistElement(event.target)) return;
    if (floatingDismissal.shouldSuppress(event.target)) {
      console.log(DEBUG_PREFIX2, "focusin-suppressed-after-close", { target: describeTarget2(event.target) });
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
    if (event.relatedTarget && !shouldHideFloatingUi({ target: event.relatedTarget, editable: editable_exports })) return;
    setTimeout(() => {
      if (shouldHideFloatingUi({ target: document.activeElement, editable: editable_exports })) hideFloatingUi();
    }, 150);
  }
  function onPointerDown(event) {
    if (shouldHideFloatingUi({ target: event.target, editable: editable_exports })) hideFloatingUi("outside-pointer");
  }
  function hideFloatingUi(reason = "unspecified") {
    console.log(DEBUG_PREFIX2, "hideFloatingUi", {
      reason,
      activeElement: describeTarget2(activeElement),
      buttonHiddenBefore: floatingButton?.element?.hidden
    });
    activeElement = null;
    floatingButton.hide();
    actionMenu.hide();
    document.getElementById("writemate-dialog")?.remove();
    console.log(DEBUG_PREFIX2, "hideFloatingUi-complete", {
      reason,
      buttonHiddenAfter: floatingButton?.element?.hidden
    });
  }
  function observeActiveElementRemoval() {
    const observer = new MutationObserver(() => {
      if (activeElement && !editable_exports?.canAssistElement(activeElement)) hideFloatingUi();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  function hideFloatingUiAfterLocationChange() {
    if (location.href === lastLocationHref) return;
    lastLocationHref = location.href;
    hideFloatingUi();
  }
  function onKeyDown(event) {
    if (event.altKey && event.key === "Enter" && activeElement && editable_exports?.canAssistElement(activeElement)) {
      event.preventDefault();
      runAction(ACTIONS.GRAMMAR);
    }
  }
  function shouldShowForCurrentPage() {
    if (!settings.enabled || !settings.showFloatingButton) return false;
    const host = location.hostname.replace(/^www\./, "");
    return !(settings.ignoredWebsites ?? []).some((domain) => host === domain || host.endsWith(`.${domain}`));
  }
  function positionActiveUi() {
    if (!activeElement || !editable_exports?.canAssistElement(activeElement) || !floatingButton) {
      hideFloatingUi();
      return;
    }
    floatingButton.positionNear(activeElement.getBoundingClientRect(), {
      margin: VIEWPORT_MARGIN,
      gap: UI_GAP,
      preferredSide: settings.buttonPosition || "right"
    });
  }
  function runPrimaryAction() {
    if (actionMenu?.isOpen()) {
      actionMenu.hide();
      return;
    }
    runAction(ACTIONS.GRAMMAR);
  }
  function toggleActionMenu() {
    if (!activeElement || !editable_exports?.canAssistElement(activeElement)) return;
    actionMenu.toggle(floatingButton.element.getBoundingClientRect(), { margin: VIEWPORT_MARGIN, gap: UI_GAP });
  }
  async function handleSecondaryAction(action) {
    if (action === ACTIONS.TRANSLATE) {
      if (!editable_exports?.canTranslateElement(activeElement)) {
        showButtonResult("idle", "No translate");
        return;
      }
      showTranslateDialog();
      return;
    }
    if (action === ACTIONS.CUSTOM) {
      showCustomPromptDialog();
      return;
    }
    await runAction(action);
  }
  async function runAction(action, extra = {}) {
    const now = Date.now();
    if (isRunning || now - lastClickAt < CLICK_DEBOUNCE_MS) return;
    lastClickAt = now;
    if (!activeElement || !editable_exports?.canAssistElement(activeElement)) return;
    if (action === ACTIONS.TRANSLATE && !editable_exports?.canTranslateElement(activeElement)) {
      showButtonResult("idle", "No translate");
      return;
    }
    const text = getEditableText(activeElement);
    if (!text.trim()) {
      showButtonResult("idle", "Empty");
      return;
    }
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (currentRequestId) sendMessage({ type: "WRITEMATE_CANCEL", requestId: currentRequestId }).catch(() => {
    });
    currentRequestId = requestId;
    isRunning = true;
    showButtonResult("loading", "Fixing\u2026");
    try {
      const result = await sendMessage({
        type: "WRITEMATE_REWRITE",
        requestId,
        action,
        text,
        targetLanguage: extra.targetLanguage,
        customPrompt: extra.customPrompt
      });
      if (currentRequestId !== requestId) return;
      replaceEditableText(activeElement, result.suggestion);
      showButtonResult("success", "\u2713 Fixed");
    } catch (error) {
      if (currentRequestId === requestId) showButtonResult("error", error.message || "Error");
    } finally {
      if (currentRequestId === requestId) currentRequestId = null;
      isRunning = false;
    }
  }
  function showButtonResult(state, label) {
    floatingButton.setState(state, label);
    if (state === "success" || state === "error" || state === "idle") {
      setTimeout(() => floatingButton?.setState("idle", "Fix"), 1400);
    }
  }
  function showTranslateDialog() {
    const languages = getTranslationLanguages();
    const select = document.createElement("select");
    select.dataset.dialogInput = "";
    for (const language of languages) {
      const option = document.createElement("option");
      option.value = language;
      option.textContent = language;
      option.selected = language === settings.defaultTranslationLanguage;
      select.append(option);
    }
    showMiniDialog({
      title: "Translate to:",
      input: select,
      submitLabel: "Translate",
      onSubmit: (dialog) => runAction(ACTIONS.TRANSLATE, { targetLanguage: dialog.querySelector("[data-dialog-input]").value })
    });
  }
  function showCustomPromptDialog() {
    const input = document.createElement("input");
    input.dataset.dialogInput = "";
    input.type = "text";
    input.placeholder = "Rewrite this more clearly";
    showMiniDialog({
      title: "Prompt:",
      input,
      submitLabel: "Run",
      onSubmit: (dialog) => runAction(ACTIONS.CUSTOM, { customPrompt: dialog.querySelector("[data-dialog-input]").value })
    });
  }
  function showMiniDialog({ title, input, submitLabel, onSubmit }) {
    document.getElementById("writemate-dialog")?.remove();
    const dialog = document.createElement("form");
    dialog.id = "writemate-dialog";
    const label = document.createElement("label");
    label.append(document.createTextNode(title), input);
    const actions = document.createElement("div");
    actions.className = "writemate-dialog-actions";
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = submitLabel;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.dataset.close = "";
    cancel.textContent = "Cancel";
    actions.append(submit, cancel);
    dialog.append(label, actions);
    dialog.addEventListener("mousedown", (event) => event.stopPropagation());
    dialog.addEventListener("click", (event) => {
      if (event.target.closest("[data-close]")) dialog.remove();
    });
    dialog.addEventListener("submit", async (event) => {
      event.preventDefault();
      await onSubmit(dialog);
      dialog.remove();
    });
    document.documentElement.append(dialog);
    positionDialog(dialog, floatingButton.element.getBoundingClientRect());
    dialog.querySelector("[data-dialog-input]")?.focus();
  }
  function positionDialog(dialog, anchorRect) {
    const rect = dialog.getBoundingClientRect();
    let left = anchorRect.left;
    let top = anchorRect.bottom + UI_GAP;
    if (left + rect.width > window.innerWidth - VIEWPORT_MARGIN) left = anchorRect.right - rect.width;
    if (top + rect.height > window.innerHeight - VIEWPORT_MARGIN) top = anchorRect.top - rect.height - UI_GAP;
    dialog.style.left = `${clamp3(left, VIEWPORT_MARGIN, window.innerWidth - rect.width - VIEWPORT_MARGIN)}px`;
    dialog.style.top = `${clamp3(top, VIEWPORT_MARGIN, window.innerHeight - rect.height - VIEWPORT_MARGIN)}px`;
  }
  function isWriteMateUi(target) {
    return FloatingVisibility_exports?.isWriteMateUiTarget(target) ?? false;
  }
  function describeTarget2(target) {
    if (!target) return null;
    return {
      tagName: target.tagName,
      id: target.id,
      className: String(target.className ?? ""),
      isConnected: target.isConnected
    };
  }
  function clamp3(value, min, max) {
    if (max < min) return min;
    return Math.min(Math.max(value, min), max);
  }
})();
