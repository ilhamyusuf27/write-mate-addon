import test from 'node:test';
import assert from 'node:assert/strict';

import { OpenRouterProvider } from '../src/providers/OpenRouterProvider.js';
import { OpenAIProvider } from '../src/providers/OpenAIProvider.js';
import { createAIProvider } from '../src/services/AIService.js';

const keyOption = 'api' + 'Key';

test('OpenRouterProvider calls configurable OpenAI-compatible chat completions endpoint', async () => {
  const calls = [];
  const key = ['test', 'router', 'key'].join('-');
  const provider = new OpenRouterProvider({
    [keyOption]: key,
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-5-mini',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'Fixed text' } }] }),
      };
    },
  });

  const result = await provider.generate('Fix this');

  assert.equal(result, 'Fixed text');
  assert.equal(calls[0].url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[0].options.headers.Authorization, `Bearer ${key}`);
  assert.equal(JSON.parse(calls[0].options.body).model, 'openai/gpt-5-mini');
});

test('OpenAIProvider keeps provider-specific request logic outside UI', async () => {
  const calls = [];
  const key = ['test', 'openai', 'key'].join('-');
  const provider = new OpenAIProvider({
    [keyOption]: key,
    model: 'gpt-4.1-mini',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        json: async () => ({ output_text: 'Corrected text' }),
      };
    },
  });

  const result = await provider.generate('Fix this');

  assert.equal(result, 'Corrected text');
  assert.equal(calls[0].url, 'https://api.openai.com/v1/responses');
  assert.equal(JSON.parse(calls[0].options.body).model, 'gpt-4.1-mini');
});

test('providers call fetch without binding it to the provider instance', async () => {
  const key = ['test', 'router', 'key'].join('-');
  const provider = new OpenRouterProvider({
    [keyOption]: key,
    fetchImpl: function (_url, _options) {
      if (this instanceof OpenRouterProvider) {
        throw new TypeError('fetch called on an object that does not implement interface Window');
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'Fixed text' } }] }),
      });
    },
  });

  assert.equal(await provider.generate('Fix this'), 'Fixed text');
});

test('createAIProvider selects configured provider', () => {
  assert.ok(createAIProvider({ provider: 'openrouter', openRouterToken: 'router-token' }) instanceof OpenRouterProvider);
  assert.ok(createAIProvider({ provider: 'openai', openaiToken: 'openai-token' }) instanceof OpenAIProvider);
  assert.throws(() => createAIProvider({ provider: 'missing' }), /Unsupported AI provider/);
});
