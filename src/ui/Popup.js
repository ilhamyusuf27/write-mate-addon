export function renderPopup({ settings, maskedToken, connected, onEdit, onSettings }) {
  const providerLabel = settings.provider === 'openrouter' ? 'OpenRouter' : 'OpenAI';
  const model = settings.provider === 'openrouter' ? settings.openRouterModel : settings.openaiModel;
  document.body.innerHTML = `
    <main class="popup-card">
      <header>
        <div class="brand"><img src="../../icons/logo.png" alt="" aria-hidden="true"><h1>WriteMate</h1></div>
        <span class="status ${connected ? 'connected' : 'missing'}">${connected ? '✓ Connected' : 'Needs setup'}</span>
      </header>
      <dl>
        <div><dt>Provider</dt><dd>${providerLabel}</dd></div>
        <div><dt>Current Model</dt><dd>${model || 'Not set'}</dd></div>
        <div><dt>API Key</dt><dd>${maskedToken}</dd></div>
      </dl>
      <button id="edit" type="button">Edit</button>
      <section>
        <h2>Recent Usage</h2>
        <p>${settings.recentUsage?.length ? settings.recentUsage.join('<br>') : 'No recent fixes yet.'}</p>
      </section>
      <nav>
        <button id="settings" type="button">Open Settings</button>
        <a href="https://github.com" target="_blank" rel="noreferrer">About</a>
      </nav>
    </main>
  `;
  document.getElementById('edit')?.addEventListener('click', onEdit);
  document.getElementById('settings')?.addEventListener('click', onSettings);
}

export function renderOnboarding({ providers, onContinue }) {
  document.body.innerHTML = `
    <main class="popup-card onboarding">
      <div class="brand"><img src="../../icons/logo.png" alt="" aria-hidden="true"><h1>Welcome to WriteMate</h1></div>
      <p>Choose Provider</p>
      <form id="onboarding-form">
        ${providers.map((provider, index) => `
          <label><input type="radio" name="provider" value="${provider.id}" ${index === 0 ? 'checked' : ''}> ${provider.label}</label>
        `).join('')}
        <button type="submit">Continue</button>
      </form>
    </main>
  `;
  document.getElementById('onboarding-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    onContinue?.(new FormData(event.currentTarget).get('provider'));
  });
}
