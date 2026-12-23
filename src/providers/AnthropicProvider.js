import Anthropic from '@anthropic-ai/sdk';

export const ANTHROPIC_DEFAULT_MODEL = 'claude-opus-5-6';

// Older models that reject `output_config.effort` with a 400: Claude 3.x, Haiku 4.5,
// Sonnet 4 / 4.5 and Opus 4 / 4.1 (dated IDs like claude-sonnet-4-20250514 included).
const NO_EFFORT_MODELS = /^claude-(3|haiku-4|sonnet-4-5|sonnet-4-2|opus-4-1|opus-4-2)/;

export class AnthropicProvider {
  constructor({ apiKey, model = ANTHROPIC_DEFAULT_MODEL, fetchImpl } = {}) {
    this.apiKey = apiKey;
    this.model = model || ANTHROPIC_DEFAULT_MODEL;
    this.fetchImpl = fetchImpl;
  }

  async generate(prompt, { signal } = {}) {
    if (!this.apiKey) throw new Error('Please add your Anthropic API key in WriteMate settings.');

    // Each user brings their own key into their own browser, so allowing browser use is
    // intended here: the key lives in extension storage and is only sent to Anthropic.
    const client = new Anthropic({
      apiKey: this.apiKey,
      dangerouslyAllowBrowser: true,
      ...(this.fetchImpl ? { fetch: (...args) => this.fetchImpl(...args) } : {}),
    });

    const params = {
      model: this.model,
      max_tokens: 16000,
      messages: [{ role: 'user', content: prompt }],
      // Retry on a fallback model if this one declines for policy reasons.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    };
    // Rewriting a paragraph is a simple, latency-sensitive task.
    if (!NO_EFFORT_MODELS.test(this.model)) params.output_config = { effort: 'low' };

    let response;
    try {
      response = await client.beta.messages.create(params, { signal });
    } catch (error) {
      throw toFriendlyError(error);
    }

    if (response.stop_reason === 'refusal') {
      throw new Error('Claude declined to rewrite this text.');
    }

    const outputText = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();
    if (!outputText) throw new Error('No suggestion returned.');
    return outputText;
  }
}

function toFriendlyError(error) {
  if (error instanceof Anthropic.APIUserAbortError) return error;
  if (error instanceof Anthropic.AuthenticationError) return new Error('Please update your Anthropic API key.');
  if (error instanceof Anthropic.PermissionDeniedError) return new Error('This Anthropic API key cannot be used from a browser extension.');
  if (error instanceof Anthropic.NotFoundError) return new Error('Anthropic model not found. Check the model name in WriteMate settings.');
  if (error instanceof Anthropic.RateLimitError) return new Error('Please wait before trying again.');
  if (error instanceof Anthropic.BadRequestError) return new Error(`Anthropic rejected the request: ${error.message}`);
  return new Error('Unable to contact Anthropic.');
}
