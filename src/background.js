import { generateText } from './services/AIService.js';
import { createStorage, getProviderToken, normalizeSettings } from './services/Storage.js';

const runtimeApi = globalThis.browser ?? globalThis.chrome;
const storage = createStorage(runtimeApi);
const activeRequests = new Map();

async function getSettings() {
  return storage.getSettings();
}

async function saveSettings(settings) {
  return storage.saveSettings(settings ?? {});
}

async function rewrite(message) {
  const settings = await getSettings();
  if (!settings.enabled) throw new Error('WriteMate is disabled.');

  const requestId = message.requestId ?? crypto.randomUUID?.() ?? String(Date.now());
  activeRequests.get(requestId)?.abort();
  const controller = new AbortController();
  activeRequests.set(requestId, controller);

  try {
    const suggestion = await generateText({
      action: message.action,
      text: message.text,
      targetLanguage: message.targetLanguage,
      customPrompt: message.customPrompt,
      settings,
      signal: controller.signal,
    });
    await recordUsage(message.action ?? settings.defaultAction);
    return { suggestion };
  } finally {
    activeRequests.delete(requestId);
  }
}

async function recordUsage(action) {
  const settings = await getSettings();
  const label = `${new Date().toLocaleString()} · ${action}`;
  await saveSettings({ recentUsage: [label, ...(settings.recentUsage ?? [])].slice(0, 5) });
}

async function validateProvider(settingsPatch) {
  const settings = normalizeSettings({ ...(await getSettings()), ...(settingsPatch ?? {}) });
  if (!getProviderToken(settings)) throw new Error('Enter an API key first.');
  await generateText({ action: 'grammar', text: 'This are a test.', settings });
  await saveSettings({ ...settingsPatch, onboardingComplete: true });
  return getSettings();
}

async function handleMessage(message) {
  switch (message?.type) {
    case 'WRITEMATE_GET_SETTINGS':
      return getSettings();
    case 'WRITEMATE_SAVE_SETTINGS':
      return saveSettings(message.settings);
    case 'WRITEMATE_VALIDATE_PROVIDER':
      return validateProvider(message.settings);
    case 'WRITEMATE_CANCEL':
      activeRequests.get(message.requestId)?.abort();
      activeRequests.delete(message.requestId);
      return { cancelled: true };
    case 'WRITEMATE_REWRITE':
      return rewrite(message);
    default:
      return undefined;
  }
}

runtimeApi.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings();
  await saveSettings(settings);
});

runtimeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: error.message || String(error) }));
  return true;
});
