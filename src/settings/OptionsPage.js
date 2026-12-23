import { getTranslationLanguages } from '../services/PromptBuilder.js';
import { CUSTOM_PRESETS, getCustomPreset, hostPermissionFor } from '../providers/presets.js';

const runtimeApi = globalThis.browser ?? globalThis.chrome;
const form = document.querySelector('#settings-form');
const status = document.querySelector('#status');

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    runtimeApi.runtime.sendMessage(message, (response) => {
      const lastError = runtimeApi.runtime.lastError;
      if (lastError) return reject(new Error(lastError.message));
      if (!response?.ok) return reject(new Error(response?.error || 'Unable to save settings.'));
      resolve(response.result);
    });
  });
}

function field(id) {
  return document.getElementById(id);
}

function setValue(id, value) {
  field(id).value = value ?? '';
}

function setChecked(id, value) {
  field(id).checked = Boolean(value);
}

function populateLanguages() {
  const select = field('default-translation-language');
  if (select.options.length) return;
  for (const language of getTranslationLanguages()) {
    const option = document.createElement('option');
    option.value = language;
    option.textContent = language;
    select.append(option);
  }
}

function populatePresets() {
  const select = field('custom-preset');
  if (select.options.length) return;
  for (const preset of CUSTOM_PRESETS) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.label;
    select.append(option);
  }
}

function showSelectedProvider() {
  const provider = field('provider').value;
  for (const fieldset of document.querySelectorAll('fieldset[data-provider]')) {
    fieldset.hidden = fieldset.dataset.provider !== provider;
  }
}

function updateCustomHint() {
  const preset = getCustomPreset(field('custom-preset').value);
  field('custom-model').placeholder = preset.modelHint;
  const keyNote = preset.keyRequired ? 'An API key is required.' : 'An API key is optional.';
  const localNote = preset.id === 'ollama'
    ? ' Start Ollama with OLLAMA_ORIGINS=chrome-extension://*,moz-extension://* so it accepts requests from WriteMate.'
    : preset.id === 'lmstudio' ? ' Start the LM Studio server with CORS enabled.' : '';
  field('custom-hint').textContent = `Model: ${preset.modelHint}. ${keyNote}${localNote}`;
}

field('provider').addEventListener('change', showSelectedProvider);
field('custom-preset').addEventListener('change', () => {
  const preset = getCustomPreset(field('custom-preset').value);
  if (preset.baseUrl) setValue('custom-base-url', preset.baseUrl);
  updateCustomHint();
});

// Base URL of the provider being saved, for the host-permission request.
function selectedBaseUrl() {
  const ids = { openrouter: 'openrouter-base-url', sumopod: 'sumopod-base-url', custom: 'custom-base-url' };
  const id = ids[field('provider').value];
  return id ? field(id).value.trim() : '';
}

// Must run straight from the click: browsers only show permission prompts during a user action.
function requestHostPermission() {
  const origin = hostPermissionFor(selectedBaseUrl());
  if (!origin || !runtimeApi.permissions?.request) return Promise.resolve({ origin, granted: true });
  return runtimeApi.permissions.request({ origins: [origin] })
    .then((granted) => ({ origin, granted }))
    .catch(() => ({ origin, granted: false }));
}

async function loadSettings() {
  populateLanguages();
  populatePresets();
  const settings = await sendMessage({ type: 'WRITEMATE_GET_SETTINGS' });
  setChecked('enabled', settings.enabled);
  setChecked('dark-mode', settings.darkMode);
  setChecked('show-floating-button', settings.showFloatingButton);
  setValue('button-position', settings.buttonPosition);
  setValue('provider', settings.provider);
  setValue('openai-token', settings.openaiToken);
  setValue('openai-model', settings.openaiModel);
  setValue('openrouter-token', settings.openRouterToken);
  setValue('openrouter-base-url', settings.openRouterBaseUrl);
  setValue('openrouter-model', settings.openRouterModel);
  setValue('sumopod-token', settings.sumopodToken);
  setValue('sumopod-base-url', settings.sumopodBaseUrl);
  setValue('sumopod-model', settings.sumopodModel);
  setValue('anthropic-token', settings.anthropicToken);
  setValue('anthropic-model', settings.anthropicModel);
  setValue('custom-preset', settings.customPreset);
  setValue('custom-base-url', settings.customBaseUrl);
  setValue('custom-token', settings.customToken);
  setValue('custom-model', settings.customModel);
  showSelectedProvider();
  updateCustomHint();
  setValue('default-action', settings.defaultAction);
  setValue('default-translation-language', settings.defaultTranslationLanguage);
  setValue('ignored-websites', (settings.ignoredWebsites ?? []).join('\n'));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const permission = requestHostPermission();
  status.textContent = 'Saving…';
  try {
    await sendMessage({
      type: 'WRITEMATE_SAVE_SETTINGS',
      settings: {
        enabled: field('enabled').checked,
        darkMode: field('dark-mode').checked,
        showFloatingButton: field('show-floating-button').checked,
        buttonPosition: field('button-position').value,
        provider: field('provider').value,
        openaiToken: field('openai-token').value.trim(),
        openaiModel: field('openai-model').value.trim() || 'gpt-4.1-mini',
        openRouterToken: field('openrouter-token').value.trim(),
        openRouterBaseUrl: field('openrouter-base-url').value.trim() || 'https://openrouter.ai/api/v1',
        openRouterModel: field('openrouter-model').value.trim() || 'openai/gpt-5-mini',
        sumopodToken: field('sumopod-token').value.trim(),
        sumopodBaseUrl: field('sumopod-base-url').value.trim() || 'https://ai.sumopod.com/v1',
        sumopodModel: field('sumopod-model').value.trim() || 'gpt-4o-mini',
        anthropicToken: field('anthropic-token').value.trim(),
        anthropicModel: field('anthropic-model').value.trim() || 'claude-opus-5-6',
        customPreset: field('custom-preset').value,
        customBaseUrl: field('custom-base-url').value.trim(),
        customToken: field('custom-token').value.trim(),
        customModel: field('custom-model').value.trim(),
        defaultAction: field('default-action').value,
        defaultTranslationLanguage: field('default-translation-language').value,
        ignoredWebsites: field('ignored-websites').value.split('\n').map((site) => site.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean),
      },
    });
    const { origin, granted } = await permission;
    status.textContent = granted
      ? 'Saved.'
      : `Saved, but WriteMate was not allowed to reach ${origin.replace('/*', '')}. Click Save again to allow it.`;
  } catch (error) {
    status.textContent = error.message;
  }
});

loadSettings().catch((error) => {
  status.textContent = error.message;
});
