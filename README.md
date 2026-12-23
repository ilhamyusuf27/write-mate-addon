# WriteMate

<p align="center">
  <img src="icons/logo.png" alt="WriteMate logo" width="128" height="128">
</p>

WriteMate is a Manifest V3 writing assistant extension for Firefox and Chromium-based browsers (Chrome, Edge, Brave, Opera, Vivaldi). It shows a small floating button beside editable fields and fixes writing in-place with one click.

## Current UX

- Focus any supported editable field.
- A floating WriteMate button appears beside the field.
- Click the main button to run the default Grammar Fix immediately.
- The extension reads the current text, sends it to the background service worker, calls the selected AI provider, and automatically replaces the original text.
- A short success state (`✓ Fixed`) is shown after replacement.
- Click the arrow/right-side button area or right-click the button to open secondary actions.
- The floating UI hides when focus/pointer moves outside editable fields and WriteMate UI.

## Supported fields

WriteMate detects:

- `textarea`
- text-like inputs: `text`, `search`, `email`, `url`, `tel`
- `contenteditable`
- rich text textbox roles

It ignores sensitive or unsafe fields such as password, OTP, credit card, hidden, readonly, and disabled inputs.

## Writing actions

Primary action:

- Grammar Fix

Secondary menu actions:

- Grammar Fix
- Improve Writing
- Professional
- Casual
- Shorter
- Longer
- Translate…
- Custom Prompt…

Translate opens a small popup with these languages:

- English
- Indonesian
- Dutch
- German
- French
- Spanish
- Japanese
- Chinese
- Korean

Custom Prompt opens a small prompt modal and replaces the original text automatically after running.

## AI providers

Provider calls are handled only in the background script. API keys are stored in `browser.storage.local` and are never exposed to content scripts.

Implemented providers:

- OpenRouter
  - Default base URL: `https://openrouter.ai/api/v1`
  - Default model: `openai/gpt-5-mini`
- OpenAI
  - Default model: `gpt-4.1-mini`
- SumoPod
  - Default base URL: `https://ai.sumopod.com/v1`
  - Default model: `gpt-4o-mini` (set any model your SumoPod account offers)

Provider code lives in:

- `src/providers/OpenAIProvider.js`
- `src/providers/OpenRouterProvider.js`
- `src/providers/SumoPodProvider.js`
- `src/services/AIService.js`

## Extension popup

Clicking the toolbar icon opens the WriteMate popup. It shows:

- connection status
- selected provider
- current model
- masked API key
- recent usage
- Edit
- Open Settings
- About

If no API key is configured, the popup shows onboarding instead of opening Settings automatically.

## Settings

The settings page includes:

- General
  - Enable extension
  - Dark mode
  - Show floating button
  - Button position
- Provider
  - OpenAI
  - OpenRouter
  - SumoPod
  - API key
  - Model
  - OpenRouter / SumoPod base URL
- Prompt Settings
  - Default action
  - Default translation language
- Ignored Websites
- Keyboard Shortcut: `Alt+Enter`
- Future: Sync settings

## Project structure

```text
src/
  background.js
  content/
    content-script.js
    content.css
    editable.js
  providers/
    OpenAIProvider.js
    OpenRouterProvider.js
    SumoPodProvider.js
  services/
    AIService.js
    PromptBuilder.js
    Storage.js
  ui/
    ActionMenu.js
    FloatingButton.js
    FloatingVisibility.js
    Popup.js
  popup/
    popup.html
    popup.js
    popup.css
  options/
    options.html
    options.js
    options.css
  settings/
    OptionsPage.js
tests/
  *.test.mjs
  editable.test.js
```

## Local verification

```bash
npm run build
npm test
npm run lint:manifest
npm run verify
```

## Load in Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click `Load Temporary Add-on...`.
3. Select this project's `manifest.json`.
4. Click the WriteMate toolbar icon.
5. Choose a provider and enter an API key if onboarding appears.
6. Focus a textarea, text input, or supported rich text editor on a normal web page.
7. Click the floating WriteMate button to fix text in one click.

## Load in Chrome / Edge / other Chromium browsers

1. Run `npm run build:chrome`. This writes a Chromium-ready copy to `dist/chrome` without the Firefox-only manifest keys.
2. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the `dist/chrome` folder.
5. Pin WriteMate from the extensions menu and set up a provider as above.

You can also load the project root directly. It works, but Chromium will list warnings for the Firefox-only keys (`browser_specific_settings`, `background.scripts`).

## Releasing

CI (`.github/workflows/ci.yml`) runs on every push to `main` and on pull requests. It rebuilds `content.js` and fails if the committed bundle is stale, runs the tests and manifest check, and builds the Chromium package.

To publish a new version:

```bash
npm version patch        # or minor / major: bumps package.json + manifest.json, commits, tags vX.Y.Z
git push --follow-tags
```

The tag starts `.github/workflows/release.yml`. It checks that the tag matches `manifest.json` and `package.json`, builds and tests, and then creates a GitHub Release with two attachments:

- `writemate-firefox-X.Y.Z.zip`
- `writemate-chrome-X.Y.Z.zip` (unzip it and use **Load unpacked**)

Run `npm run build` and commit `content.js` before bumping, or CI will fail on a stale bundle.

## Notes

The original PRD discussed reusing a ChatGPT web session. The current implementation intentionally uses official API-compatible provider calls instead because they are more reliable for an extension. Provider logic is isolated so additional providers such as Anthropic, Gemini, Ollama, or LM Studio can be added later.
