import { generateText } from './services/AIService.js';
import { createStorage, getProviderBaseUrl, isProviderReady, normalizeSettings } from './services/Storage.js';
import { hostPermissionFor } from './providers/presets.js';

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

  await ensureHostPermission(settings);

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
  if (!isProviderReady(settings)) {
    throw new Error(settings.provider === 'custom' ? 'Enter a base URL, model and (if needed) API key first.' : 'Enter an API key first.');
  }
  await ensureHostPermission(settings);
  await generateText({ action: 'grammar', text: 'This are a test.', settings });
  await saveSettings({ ...settingsPatch, onboardingComplete: true });
  return getSettings();
}

// Custom base URLs point at hosts the manifest only lists as optional. The settings
// page asks for them on save; this explains what to do if that was declined.
async function ensureHostPermission(settings) {
  const baseUrl = getProviderBaseUrl(settings);
  if (!baseUrl) return;
  const origin = hostPermissionFor(baseUrl);
  if (!origin) throw new Error('The provider base URL is not a valid http(s) URL.');
  const granted = await runtimeApi.permissions?.contains?.({ origins: [origin] });
  if (granted === false) {
    throw new Error(`WriteMate is not allowed to reach ${new URL(baseUrl).hostname} yet. Open WriteMate settings and click Save to allow it.`);
  }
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
