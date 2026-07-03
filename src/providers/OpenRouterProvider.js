export class OpenRouterProvider {
  constructor({ apiKey, baseUrl = 'https://openrouter.ai/api/v1', model = 'openai/gpt-5-mini', fetchImpl } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
    this.model = model;
    this.fetchImpl = fetchImpl
      ? (...args) => fetchImpl(...args)
      : (...args) => globalThis.fetch(...args);
  }

  async generate(prompt, { signal } = {}) {
    if (!this.apiKey) throw new Error('Please add your OpenRouter API key in WriteMate settings.');

    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://writemate.local',
        'X-Title': 'WriteMate',
      },
      body: JSON.stringify({
        model: this.model || 'openai/gpt-5-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      }),
    });

    if (!response.ok) throwProviderError(response.status, 'OpenRouter');

    const data = await response.json();
    const outputText = data.choices?.[0]?.message?.content?.trim();
    if (!outputText) throw new Error('No suggestion returned.');
    return outputText;
  }
}

function throwProviderError(status, providerName) {
  if (status === 401) throw new Error(`Please update your ${providerName} API key.`);
  if (status === 429) throw new Error('Please wait before trying again.');
  throw new Error(`Unable to contact ${providerName}.`);
}
