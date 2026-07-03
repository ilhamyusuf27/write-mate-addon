import { renderOnboarding, renderPopup } from '../ui/Popup.js';
import { getProviderModel, getProviderToken, maskToken } from '../services/Storage.js';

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
  const connected = Boolean(getProviderToken(settings));
  if (!connected && !settings.onboardingComplete) {
    renderProviderStep();
    return;
  }
  renderPopup({
    settings,
    connected,
    maskedToken: maskToken(getProviderToken(settings)),
    onEdit: () => renderKeyStep(settings.provider),
    onSettings: () => runtimeApi.runtime.openOptionsPage(),
  });
}

function renderProviderStep() {
  renderOnboarding({
    providers: [
      { id: 'openrouter', label: 'OpenRouter (Recommended)' },
      { id: 'openai', label: 'OpenAI' },
    ],
    onContinue: renderKeyStep,
  });
}

function renderKeyStep(provider) {
  const providerLabel = provider === 'openrouter' ? 'OpenRouter' : 'OpenAI';
  document.body.innerHTML = `
    <main class="popup-card onboarding">
      <h1>Welcome to WriteMate</h1>
      <p>Enter ${providerLabel} API Key</p>
      <form id="key-form">
        <input id="token" type="password" autocomplete="off" placeholder="${provider === 'openrouter' ? 'sk-or-v1-xxxxxxxxxxxxxxxx' : 'sk-...'}" required>
        <button type="submit">Validate</button>
        <p id="status" role="status"></p>
      </form>
    </main>
  `;
  document.getElementById('key-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = document.getElementById('status');
    status.textContent = 'Validating…';
    const token = document.getElementById('token').value.trim();
    const patch = provider === 'openrouter'
      ? { provider, openRouterToken: token }
      : { provider, openaiToken: token };
    try {
      await sendMessage({ type: 'WRITEMATE_VALIDATE_PROVIDER', settings: patch });
      document.body.innerHTML = `
        <main class="popup-card onboarding">
          <div class="brand"><img src="../../icons/logo.png" alt="" aria-hidden="true"><h1>✓ Connected successfully</h1></div>
          <button id="start" type="button">Start Writing</button>
        </main>
      `;
      document.getElementById('start')?.addEventListener('click', () => window.close());
    } catch (error) {
      status.textContent = error.message;
    }
  });
}

load().catch((error) => {
  document.body.innerHTML = `<main class="popup-card"><p>${error.message}</p></main>`;
});
