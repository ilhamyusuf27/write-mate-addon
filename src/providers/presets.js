// Presets for the "Custom (OpenAI-compatible)" provider. Model names change often, so the
// user types the model; `modelHint` only points them at where to find one.
export const CUSTOM_PRESETS = Object.freeze([
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', keyRequired: true, modelHint: 'A Gemini model ID from Google AI Studio' },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', keyRequired: true, modelHint: 'A model ID from console.groq.com/docs/models' },
  { id: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', keyRequired: true, modelHint: 'A model ID from api-docs.deepseek.com' },
  { id: 'mistral', label: 'Mistral', baseUrl: 'https://api.mistral.ai/v1', keyRequired: true, modelHint: 'A model ID from docs.mistral.ai' },
  { id: 'xai', label: 'xAI (Grok)', baseUrl: 'https://api.x.ai/v1', keyRequired: true, modelHint: 'A Grok model ID from docs.x.ai' },
  { id: 'together', label: 'Together AI', baseUrl: 'https://api.together.xyz/v1', keyRequired: true, modelHint: 'A model ID from api.together.ai/models' },
  { id: 'ollama', label: 'Ollama (local)', baseUrl: 'http://localhost:11434/v1', keyRequired: false, modelHint: 'A model you pulled (run "ollama list" to see them)' },
  { id: 'lmstudio', label: 'LM Studio (local)', baseUrl: 'http://localhost:1234/v1', keyRequired: false, modelHint: 'The model ID shown in LM Studio’s server tab' },
  { id: 'other', label: 'Other', baseUrl: '', keyRequired: false, modelHint: 'The model ID your provider documents' },
]);

export function getCustomPreset(id) {
  return CUSTOM_PRESETS.find((preset) => preset.id === id) ?? CUSTOM_PRESETS.at(-1);
}

// Match pattern for the host a base URL points at, e.g. "https://api.groq.com/*".
// Match patterns ignore the port, so localhost covers every local server.
export function hostPermissionFor(baseUrl) {
  try {
    const url = new URL(baseUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.protocol}//${url.hostname}/*`;
  } catch {
    return null;
  }
}
