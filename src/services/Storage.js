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
  onboardingComplete: false,
});

const PROVIDERS = Object.freeze({
  openrouter: { label: 'OpenRouter', tokenKey: 'openRouterToken', modelKey: 'openRouterModel' },
  openai: { label: 'OpenAI', tokenKey: 'openaiToken', modelKey: 'openaiModel' },
  sumopod: { label: 'SumoPod', tokenKey: 'sumopodToken', modelKey: 'sumopodModel' },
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
    ignoredWebsites: Array.isArray(settings.ignoredWebsites) ? settings.ignoredWebsites : [],
    recentUsage: Array.isArray(settings.recentUsage) ? settings.recentUsage.slice(0, 5) : [],
  };
}

export function getProviderLabel(provider) {
  return providerInfo(provider).label;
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
