import { getCustomPreset } from '../providers/presets.js';

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  darkMode: false,
  showFloatingButton: true,
  buttonPosition: 'right',
  provider: 'openrouter',
  openaiToken: '',
  openaiModel: 'gpt-4.1-mini',
  openRouterToken: '',
  openRouterBaseUrl: 'https://openrouter.ai/api/v1',
  openRouterModel: 'openai/gpt-5-mini',
  defaultAction: 'grammar',
  defaultTranslationLanguage: 'English',
  ignoredWebsites: [],
  recentUsage: [],
  sumopodToken: '',
  sumopodBaseUrl: 'https://ai.sumopod.com/v1',
  sumopodModel: 'gpt-4o-mini',
  anthropicToken: '',
  anthropicModel: 'claude-opus-5-6',
  customPreset: 'gemini',
  customBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
  customToken: '',
  customModel: '',
  onboardingComplete: false,
});

const PROVIDERS = Object.freeze({
  openrouter: { label: 'OpenRouter', tokenKey: 'openRouterToken', modelKey: 'openRouterModel', baseUrlKey: 'openRouterBaseUrl' },
  openai: { label: 'OpenAI', tokenKey: 'openaiToken', modelKey: 'openaiModel' },
  sumopod: { label: 'SumoPod', tokenKey: 'sumopodToken', modelKey: 'sumopodModel', baseUrlKey: 'sumopodBaseUrl' },
  anthropic: { label: 'Anthropic (Claude)', tokenKey: 'anthropicToken', modelKey: 'anthropicModel' },
  custom: { label: 'Custom (OpenAI-compatible)', tokenKey: 'customToken', modelKey: 'customModel', baseUrlKey: 'customBaseUrl' },
});

function providerInfo(provider) {
  return PROVIDERS[provider] ?? PROVIDERS.openai;
}

export function normalizeSettings(settings = {}) {
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    openaiToken: settings.openaiToken ?? settings.openaiApiKey ?? DEFAULT_SETTINGS.openaiToken,
    openaiModel: settings.openaiModel ?? DEFAULT_SETTINGS.openaiModel,
    openRouterToken: settings.openRouterToken ?? settings.openRouterApiKey ?? DEFAULT_SETTINGS.openRouterToken,
    openRouterBaseUrl: settings.openRouterBaseUrl ?? DEFAULT_SETTINGS.openRouterBaseUrl,
    openRouterModel: settings.openRouterModel ?? DEFAULT_SETTINGS.openRouterModel,
    sumopodToken: settings.sumopodToken ?? DEFAULT_SETTINGS.sumopodToken,
    sumopodBaseUrl: settings.sumopodBaseUrl ?? DEFAULT_SETTINGS.sumopodBaseUrl,
    sumopodModel: settings.sumopodModel ?? DEFAULT_SETTINGS.sumopodModel,
    anthropicToken: settings.anthropicToken ?? DEFAULT_SETTINGS.anthropicToken,
    anthropicModel: settings.anthropicModel || DEFAULT_SETTINGS.anthropicModel,
    customPreset: settings.customPreset ?? DEFAULT_SETTINGS.customPreset,
    customBaseUrl: settings.customBaseUrl ?? DEFAULT_SETTINGS.customBaseUrl,
    customToken: settings.customToken ?? DEFAULT_SETTINGS.customToken,
    customModel: settings.customModel ?? DEFAULT_SETTINGS.customModel,
    ignoredWebsites: Array.isArray(settings.ignoredWebsites) ? settings.ignoredWebsites : [],
    recentUsage: Array.isArray(settings.recentUsage) ? settings.recentUsage.slice(0, 5) : [],
  };
}

// With settings, the custom provider is named after its preset, e.g. "Groq".
export function getProviderLabel(provider, settings) {
  if (provider === 'custom' && settings) {
    const preset = getCustomPreset(settings.customPreset);
    return preset.id === 'other' ? 'Custom provider' : preset.label;
  }
  return providerInfo(provider).label;
}

export function getProviderBaseUrl(settings) {
  const key = providerInfo(settings.provider).baseUrlKey;
  return key ? settings[key] : '';
}

// Whether the selected provider has what it needs to run. Local servers
// (Ollama, LM Studio) and "Other" can work without an API key.
export function isProviderReady(settings) {
  if (settings.provider === 'custom') {
    const preset = getCustomPreset(settings.customPreset);
    return Boolean(settings.customBaseUrl && settings.customModel && (settings.customToken || !preset.keyRequired));
  }
  return Boolean(getProviderToken(settings));
}

export function getProviderTokenKey(provider) {
  return providerInfo(provider).tokenKey;
}

export function getProviderToken(settings) {
  return settings[providerInfo(settings.provider).tokenKey];
}

export function getProviderModel(settings) {
  return settings[providerInfo(settings.provider).modelKey];
}

export function maskToken(value) {
  if (!value) return 'Not set';
  return '•'.repeat(Math.min(14, Math.max(8, String(value).length)));
}

export function createStorage(runtimeApi = globalThis.browser ?? globalThis.chrome) {
  const area = runtimeApi?.storage?.local ?? runtimeApi?.storage?.sync;
  if (!area) throw new Error('browser.storage is unavailable');

  const get = (defaults) => {
    if (globalThis.browser?.storage) return area.get(defaults);
    return new Promise((resolve) => area.get(defaults, resolve));
  };

  const set = (values) => {
    if (globalThis.browser?.storage) return area.set(values);
    return new Promise((resolve) => area.set(values, resolve));
  };

  return {
    async getSettings() {
      return normalizeSettings(await get(DEFAULT_SETTINGS));
    },
    async saveSettings(values) {
      await set(values);
      return normalizeSettings(await get(DEFAULT_SETTINGS));
    },
  };
}
