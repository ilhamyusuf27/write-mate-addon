import { createCloseButton, renderOnboarding, renderPopup } from '../ui/Popup.js';
import { getProviderLabel, getProviderToken, getProviderTokenKey, isProviderReady, maskToken } from '../services/Storage.js';

const runtimeApi = globalThis.browser ?? globalThis.chrome;

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    runtimeApi.runtime.sendMessage(message, (response) => {
      const lastError = runtimeApi.runtime.lastError;
      if (lastError) return reject(new Error(lastError.message));
      if (!response?.ok) return reject(new Error(response?.error || 'WriteMate request failed.'));
      resolve(response.result);
    });
  });
}

async function load() {
  const settings = await sendMessage({ type: 'WRITEMATE_GET_SETTINGS' });
  const connected = isProviderReady(settings);
  if (!connected && !settings.onboardingComplete) {
    renderProviderStep();
    return;
  }
  renderPopup({
    settings,
    connected,
    maskedToken: maskToken(getProviderToken(settings)),
    onEdit: () => (settings.provider === 'custom' ? openSettings() : renderKeyStep(settings.provider)),
    onSettings: openSettings,
  });
}

function openSettings() {
  runtimeApi.runtime.openOptionsPage();
  window.close();
}

function renderProviderStep() {
  renderOnboarding({
    providers: [
      { id: 'openrouter', label: 'OpenRouter (Recommended)' },
      { id: 'openai', label: 'OpenAI' },
      { id: 'sumopod', label: 'SumoPod' },
      { id: 'anthropic', label: 'Anthropic (Claude)' },
      { id: 'custom', label: 'Other: Gemini, Groq, DeepSeek, Ollama… (opens Settings)' },
    ],
    onContinue: (provider) => (provider === 'custom' ? openSettings() : renderKeyStep(provider)),
  });
}

function createBrand(title) {
  const brand = document.createElement('div');
  brand.className = 'brand';
  const img = document.createElement('img');
  img.src = '../../icons/logo.png';
  img.alt = '';
  img.setAttribute('aria-hidden', 'true');
  const heading = document.createElement('h1');
  heading.textContent = title;
  brand.append(img, heading);
  return brand;
}

function renderKeyStep(provider) {
  const providerLabel = getProviderLabel(provider);
  document.body.replaceChildren();

  const main = document.createElement('main');
  main.className = 'popup-card onboarding';
  const heading = document.createElement('h1');
  heading.textContent = 'Welcome to WriteMate';
  const prompt = document.createElement('p');
  prompt.textContent = `Enter ${providerLabel} API Key`;
  const form = document.createElement('form');
  form.id = 'key-form';
  const tokenInput = document.createElement('input');
  tokenInput.id = 'token';
  tokenInput.type = 'password';
  tokenInput.autocomplete = 'off';
  tokenInput.placeholder = { openrouter: 'sk-or-...xxxx', anthropic: 'sk-ant-...' }[provider] ?? 'sk-...';
  tokenInput.required = true;
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Validate';
  const status = document.createElement('p');
  status.id = 'status';
  status.setAttribute('role', 'status');
  form.append(tokenInput, submit, status);
  main.append(createCloseButton(), heading, prompt, form);
  document.body.append(main);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = 'Validating…';
    const token = tokenInput.value.trim();
    const patch = { provider, [getProviderTokenKey(provider)]: token };
    try {
      await sendMessage({ type: 'WRITEMATE_VALIDATE_PROVIDER', settings: patch });
      renderConnectedStep();
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

function renderConnectedStep() {
  document.body.replaceChildren();
  const main = document.createElement('main');
  main.className = 'popup-card onboarding';
  const start = document.createElement('button');
  start.id = 'start';
  start.type = 'button';
  start.textContent = 'Start Writing';
  main.append(createCloseButton(), createBrand('✓ Connected successfully'), start);
  document.body.append(main);
  start.addEventListener('click', () => window.close());
}

load().catch((error) => {
  document.body.replaceChildren();
  const main = document.createElement('main');
  main.className = 'popup-card';
  const message = document.createElement('p');
  message.textContent = error.message;
  main.append(createCloseButton(), message);
  document.body.append(main);
});
