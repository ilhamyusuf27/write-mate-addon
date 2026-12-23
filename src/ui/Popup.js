import { getProviderLabel, getProviderModel } from '../services/Storage.js';

function clearBody() {
  document.body.replaceChildren();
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

function createButton(id, label) {
  const button = document.createElement('button');
  button.id = id;
  button.type = 'button';
  button.textContent = label;
  return button;
}

export function closePopup() {
  window.close();
}

export function createCloseButton(onClose = closePopup) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'popup-close';
  button.setAttribute('aria-label', 'Close popup');
  button.textContent = '×';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    onClose();
  });
  return button;
}

function createDefinition(label, value) {
  const row = document.createElement('div');
  const term = document.createElement('dt');
  term.textContent = label;
  const description = document.createElement('dd');
  description.textContent = value;
  row.append(term, description);
  return row;
}

export function renderPopup({ settings, maskedToken, connected, onEdit, onSettings }) {
  const providerLabel = getProviderLabel(settings.provider, settings);
  const model = getProviderModel(settings);

  clearBody();
  const main = document.createElement('main');
  main.className = 'popup-card';

  const header = document.createElement('header');
  const status = document.createElement('span');
  status.className = `status ${connected ? 'connected' : 'missing'}`;
  status.textContent = connected ? '✓ Connected' : 'Needs setup';
  const headerActions = document.createElement('div');
  headerActions.className = 'popup-header-actions';
  headerActions.append(status, createCloseButton());
  header.append(createBrand('WriteMate'), headerActions);

  const definitions = document.createElement('dl');
  definitions.append(
    createDefinition('Provider', providerLabel),
    createDefinition('Current Model', model || 'Not set'),
    createDefinition('API Key', maskedToken)
  );

  const edit = createButton('edit', 'Edit');

  const usage = document.createElement('section');
  const usageTitle = document.createElement('h2');
  usageTitle.textContent = 'Recent Usage';
  const usageText = document.createElement('p');
  if (settings.recentUsage?.length) {
    for (const item of settings.recentUsage) {
      usageText.append(document.createTextNode(item), document.createElement('br'));
    }
  } else {
    usageText.textContent = 'No recent fixes yet.';
  }
  usage.append(usageTitle, usageText);

  const nav = document.createElement('nav');
  const settingsButton = createButton('settings', 'Open Settings');
  const about = document.createElement('a');
  about.href = 'https://github.com';
  about.target = '_blank';
  about.rel = 'noreferrer';
  about.textContent = 'About';
  nav.append(settingsButton, about);

  main.append(header, definitions, edit, usage, nav);
  document.body.append(main);

  edit.addEventListener('click', onEdit);
  settingsButton.addEventListener('click', onSettings);
}

export function renderOnboarding({ providers, onContinue }) {
  clearBody();
  const main = document.createElement('main');
  main.className = 'popup-card onboarding';
  const prompt = document.createElement('p');
  prompt.textContent = 'Choose Provider';
  const form = document.createElement('form');
  form.id = 'onboarding-form';

  providers.forEach((provider, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'provider';
    input.value = provider.id;
    input.checked = index === 0;
    label.append(input, document.createTextNode(` ${provider.label}`));
    form.append(label);
  });

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.textContent = 'Continue';
  form.append(submit);
  main.append(createCloseButton(), createBrand('Welcome to WriteMate'), prompt, form);
  document.body.append(main);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onContinue?.(new FormData(event.currentTarget).get('provider'));
  });
}
