export const SUMOPOD_DEFAULT_BASE_URL = 'https://ai.sumopod.com/v1';
export const SUMOPOD_DEFAULT_MODEL = 'gpt-4o-mini';

export class SumoPodProvider {
  constructor({ apiKey, baseUrl = SUMOPOD_DEFAULT_BASE_URL, model = SUMOPOD_DEFAULT_MODEL, fetchImpl } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl || SUMOPOD_DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.model = model;
    this.fetchImpl = fetchImpl
      ? (...args) => fetchImpl(...args)
      : (...args) => globalThis.fetch(...args);
  }

  async generate(prompt, { signal } = {}) {
    if (!this.apiKey) throw new Error('Please add your SumoPod API key in WriteMate settings.');

    const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model || SUMOPOD_DEFAULT_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
      }),
    });

    if (!response.ok) throwProviderError(response.status, 'SumoPod');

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
