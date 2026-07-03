export class OpenAIProvider {
  constructor({ apiKey, model = 'gpt-4.1-mini', fetchImpl } = {}) {
    this.apiKey = apiKey;
    this.model = model;
    this.fetchImpl = fetchImpl
      ? (...args) => fetchImpl(...args)
      : (...args) => globalThis.fetch(...args);
  }

  async generate(prompt, { signal } = {}) {
    if (!this.apiKey) throw new Error('Please add your OpenAI API key in WriteMate settings.');

    const response = await this.fetchImpl('https://api.openai.com/v1/responses', {
      method: 'POST',
      signal,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model || 'gpt-4.1-mini',
        input: prompt,
        temperature: 0.2,
      }),
    });

    if (!response.ok) throwProviderError(response.status, 'OpenAI');

    const data = await response.json();
    const outputText = data.output_text
      ?? data.output?.flatMap((item) => item.content ?? [])
        .map((content) => content.text ?? '')
        .join('')
        .trim();

    if (!outputText) throw new Error('No suggestion returned.');
    return outputText.trim();
  }
}

function throwProviderError(status, providerName) {
  if (status === 401) throw new Error(`Please update your ${providerName} API key.`);
  if (status === 429) throw new Error('Please wait before trying again.');
  throw new Error(`Unable to contact ${providerName}.`);
}
