import { getTranslationLanguages } from '../services/PromptBuilder.js';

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

async function loadSettings() {
  populateLanguages();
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
  setValue('default-action', settings.defaultAction);
  setValue('default-translation-language', settings.defaultTranslationLanguage);
  setValue('ignored-websites', (settings.ignoredWebsites ?? []).join('\n'));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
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
        defaultAction: field('default-action').value,
        defaultTranslationLanguage: field('default-translation-language').value,
        ignoredWebsites: field('ignored-websites').value.split('\n').map((site) => site.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean),
      },
    });
    status.textContent = 'Saved.';
  } catch (error) {
    status.textContent = error.message;
  }
});

loadSettings().catch((error) => {
  status.textContent = error.message;
});
