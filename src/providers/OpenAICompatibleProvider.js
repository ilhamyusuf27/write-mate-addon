// Any service that speaks the OpenAI chat-completions format: Gemini, Groq, DeepSeek,
// Mistral, xAI, Together, and local servers such as Ollama or LM Studio.
export class OpenAICompatibleProvider {
  constructor({ apiKey, baseUrl, model, name = 'your AI provider', keyRequired = true, fetchImpl } = {}) {
    this.apiKey = apiKey;
    this.baseUrl = String(baseUrl || '').replace(/\/+$/, '');
    this.model = model;
    this.name = name;
    this.keyRequired = keyRequired;
    this.fetchImpl = fetchImpl
      ? (...args) => fetchImpl(...args)
      : (...args) => globalThis.fetch(...args);
  }

  async generate(prompt, { signal } = {}) {
    if (!this.baseUrl) throw new Error('Add a base URL for your custom provider in WriteMate settings.');
    if (!this.model) throw new Error(`Add a model name for ${this.name} in WriteMate settings.`);
    if (this.keyRequired && !this.apiKey) throw new Error(`Please add your ${this.name} API key in WriteMate settings.`);

    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        signal,
        headers,
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
        }),
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw error;
      throw new Error(`Unable to contact ${this.name}. Check the base URL, and that the server allows requests from extensions.`);
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error(`Please update your ${this.name} API key.`);
      if (response.status === 404) throw new Error(`${this.name} returned 404. Check the base URL and model name.`);
      if (response.status === 429) throw new Error('Please wait before trying again.');
      throw new Error(`Unable to contact ${this.name}.`);
    }

    const data = await response.json();
    const outputText = data.choices?.[0]?.message?.content?.trim();
    if (!outputText) throw new Error('No suggestion returned.');
    return outputText;
  }
}
