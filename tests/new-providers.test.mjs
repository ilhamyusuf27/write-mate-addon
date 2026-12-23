import test from 'node:test';
import assert from 'node:assert/strict';

import { AnthropicProvider } from '../src/providers/AnthropicProvider.js';
import { OpenAICompatibleProvider } from '../src/providers/OpenAICompatibleProvider.js';
import { CUSTOM_PRESETS, getCustomPreset, hostPermissionFor } from '../src/providers/presets.js';
import { createAIProvider } from '../src/services/AIService.js';
import { getProviderBaseUrl, getProviderLabel, isProviderReady, normalizeSettings } from '../src/services/Storage.js';

const keyOption = 'api' + 'Key';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function anthropicMessage(content, stopReason = 'end_turn') {
  return {
    id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-6',
    content, stop_reason: stopReason, stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 5 },
  };
}

test('AnthropicProvider sends a Messages API request with low effort and default fallbacks', async () => {
  const calls = [];
  const key = ['test', 'anthropic', 'key'].join('-');
  const provider = new AnthropicProvider({
    [keyOption]: key,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return jsonResponse(anthropicMessage([{ type: 'text', text: ' Fixed text ' }]));
    },
  });

  assert.equal(await provider.generate('Fix this'), 'Fixed text');
  assert.match(calls[0].url, /^https:\/\/api\.anthropic\.com\/v1\/messages/);
  const headers = new Headers(calls[0].init.headers);
  assert.equal(headers.get('authorization'), `Bearer ${key}`);
  assert.equal(headers.get('anthropic-dangerous-direct-browser-access'), 'true');
  assert.match(headers.get('anthropic-beta'), /server-side-fallback-2026-07-01/);
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.model, 'claude-opus-5-6');
  assert.equal(body.fallbacks, 'default');
  assert.deepEqual(body.output_config, { effort: 'low' });
  assert.equal(body.temperature, undefined);
  assert.equal(body.messages[0].content, 'Fix this');
});

test('AnthropicProvider leaves effort out for models that reject it', async () => {
  let body;
  const provider = new AnthropicProvider({
    [keyOption]: 'k',
    model: 'claude-haiku-4-5',
    fetchImpl: async (_url, init) => {
      body = JSON.parse(init.body);
      return jsonResponse(anthropicMessage([{ type: 'text', text: 'ok' }]));
    },
  });
  await provider.generate('x');
  assert.equal(body.output_config, undefined);
});

test('AnthropicProvider turns refusals and API errors into readable messages', async () => {
  const refusing = new AnthropicProvider({
    [keyOption]: 'k',
    fetchImpl: async () => jsonResponse(anthropicMessage([], 'refusal')),
  });
  await assert.rejects(refusing.generate('x'), /declined/);

  const unauthorized = new AnthropicProvider({
    [keyOption]: 'k',
    fetchImpl: async () => jsonResponse({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }, 401),
  });
  await assert.rejects(unauthorized.generate('x'), /update your Anthropic API key/);

  await assert.rejects(new AnthropicProvider().generate('x'), /Anthropic API key/);
});

test('OpenAICompatibleProvider calls the preset base URL and skips auth for keyless local servers', async () => {
  const calls = [];
  const provider = new OpenAICompatibleProvider({
    baseUrl: 'http://localhost:11434/v1/',
    model: 'llama3',
    name: 'Ollama (local)',
    keyRequired: false,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return { ok: true, json: async () => ({ choices: [{ message: { content: 'Fixed' } }] }) };
    },
  });

  assert.equal(await provider.generate('Fix this'), 'Fixed');
  assert.equal(calls[0].url, 'http://localhost:11434/v1/chat/completions');
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(JSON.parse(calls[0].options.body).model, 'llama3');
});

test('OpenAICompatibleProvider explains missing settings and failures', async () => {
  await assert.rejects(new OpenAICompatibleProvider({ baseUrl: 'https://api.groq.com/openai/v1', name: 'Groq' }).generate('x'), /model name for Groq/);
  await assert.rejects(new OpenAICompatibleProvider({ baseUrl: 'https://api.groq.com/openai/v1', model: 'm', name: 'Groq' }).generate('x'), /Groq API key/);
  const offline = new OpenAICompatibleProvider({
    baseUrl: 'http://localhost:1234/v1', model: 'm', name: 'LM Studio', keyRequired: false,
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
  });
  await assert.rejects(offline.generate('x'), /Unable to contact LM Studio/);
});

test('createAIProvider builds Anthropic and custom providers', () => {
  assert.ok(createAIProvider({ provider: 'anthropic', anthropicToken: 't' }) instanceof AnthropicProvider);
  const custom = createAIProvider(normalizeSettings({ provider: 'custom', customPreset: 'groq', customBaseUrl: 'https://api.groq.com/openai/v1', customModel: 'm' }));
  assert.ok(custom instanceof OpenAICompatibleProvider);
  assert.equal(custom.name, 'Groq');
  assert.equal(custom.keyRequired, true);
});

test('presets have unique ids and valid base URLs', () => {
  const ids = CUSTOM_PRESETS.map((preset) => preset.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const preset of CUSTOM_PRESETS.filter((p) => p.baseUrl)) assert.ok(hostPermissionFor(preset.baseUrl), preset.id);
  assert.equal(getCustomPreset('missing').id, 'other');
});

test('hostPermissionFor builds match patterns that ignore ports and paths', () => {
  assert.equal(hostPermissionFor('https://api.groq.com/openai/v1'), 'https://api.groq.com/*');
  assert.equal(hostPermissionFor('http://localhost:11434/v1'), 'http://localhost/*');
  assert.equal(hostPermissionFor('ftp://example.com'), null);
  assert.equal(hostPermissionFor('not a url'), null);
});

test('isProviderReady allows keyless local presets but requires a key elsewhere', () => {
  const ollama = normalizeSettings({ provider: 'custom', customPreset: 'ollama', customBaseUrl: 'http://localhost:11434/v1', customModel: 'llama3' });
  assert.equal(isProviderReady(ollama), true);
  assert.equal(isProviderReady({ ...ollama, customModel: '' }), false);
  const gemini = normalizeSettings({ provider: 'custom', customPreset: 'gemini', customModel: 'm' });
  assert.equal(isProviderReady(gemini), false);
  assert.equal(isProviderReady({ ...gemini, customToken: 'k' }), true);
  assert.equal(isProviderReady(normalizeSettings({ provider: 'anthropic', anthropicToken: 'k' })), true);
  assert.equal(isProviderReady(normalizeSettings({ provider: 'anthropic' })), false);
});

test('provider labels and base URLs', () => {
  assert.equal(getProviderLabel('anthropic'), 'Anthropic (Claude)');
  assert.equal(getProviderLabel('custom', normalizeSettings({ customPreset: 'deepseek' })), 'DeepSeek');
  assert.equal(getProviderLabel('custom', normalizeSettings({ customPreset: 'other' })), 'Custom provider');
  assert.equal(getProviderBaseUrl(normalizeSettings({ provider: 'openai' })), '');
  assert.equal(getProviderBaseUrl(normalizeSettings({ provider: 'sumopod' })), 'https://ai.sumopod.com/v1');
  assert.equal(normalizeSettings({}).anthropicModel, 'claude-opus-5-6');
});
