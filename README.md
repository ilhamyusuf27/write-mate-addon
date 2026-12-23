<div align="center">

<img src="icons/logo.png" alt="WriteMate logo" width="112" height="112">

# WriteMate

**Fix, rewrite and translate text right where you type, in one click.**

A floating button appears next to any text field. Click it and your text is fixed in place, with no copy-pasting into a chat window.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4f46e5)
![Firefox](https://img.shields.io/badge/Firefox-140%2B-FF7139?logo=firefoxbrowser&logoColor=white)
![Chrome](https://img.shields.io/badge/Chrome%20%2F%20Edge%20%2F%20Brave-supported-4285F4?logo=googlechrome&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow)
![Providers](https://img.shields.io/badge/AI-Claude%20·%20OpenAI%20·%20Gemini%20·%20Groq%20·%20Ollama%20·%20more-10b981)

[Install](#-install) · [How to use](#-how-to-use) · [Features](#-features) · [Providers](#-ai-providers) · [Development](#-development)

<br>

<img src="docs/images/demo-quick-fix.gif" alt="Clicking the WriteMate Fix button corrects the grammar of an email draft in place" width="760">

</div>

---

## ✨ Highlights

- **One click:** focus a field and press **Fix**, and the corrected text replaces the original.
- **Works almost anywhere:** textareas, text inputs, `contenteditable` and rich-text editors.
- **More than grammar:** improve, make it professional or casual, shorter or longer, translate to 9 languages, or run your own prompt.
- **Bring your own AI:** Claude, OpenAI, OpenRouter, SumoPod, Gemini, Groq, DeepSeek, Mistral, xAI, Together, or a local model through Ollama or LM Studio.
- **Safe by default:** never runs on password, OTP, credit-card, hidden, read-only or disabled fields.
- **Keyboard friendly:** press <kbd>Alt</kbd> + <kbd>Enter</kbd> to fix the focused field without touching the mouse.

## 📦 Install

Download the latest zip for your browser from the [**Releases page**](../../releases/latest).

<details open>
<summary><b>Chrome, Edge, Brave, Opera, Vivaldi</b></summary>

1. Download `writemate-chrome-X.Y.Z.zip` and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped folder.
5. Pin WriteMate from the puzzle-piece menu so the icon stays in the toolbar.

</details>

<details>
<summary><b>Firefox</b></summary>

1. Download `writemate-firefox-X.Y.Z.zip`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select the zip.

> The Firefox build is not signed by Mozilla yet, so Firefox removes it when the browser restarts.

</details>

## 🚀 How to use

### 1. Connect an AI provider

Click the WriteMate icon in the toolbar. The first time, it asks you to pick a provider and paste an API key, then checks that the key works. After that, the popup shows your connection, model and recent activity.

<p align="center">
  <img src="docs/images/popup.png" alt="WriteMate popup showing a connected OpenRouter provider, model and recent usage" width="320">
</p>

### 2. Click into any text field

The **Fix** button appears beside the field you're typing in. It hides again when you click away, and **×** closes it.

<p align="center">
  <img src="docs/images/floating-button.png" alt="The floating WriteMate Fix button next to an email draft" width="760">
</p>

### 3. Press Fix, or choose another action

- **Fix** (or <kbd>Alt</kbd> + <kbd>Enter</kbd>) runs a grammar fix and replaces the text. The button shows `Fixing…` and then `✓ Fixed`.
- The **⌄ arrow** (or a right-click on the button) opens every other action.

<p align="center">
  <img src="docs/images/action-menu.png" alt="The WriteMate action menu: Grammar Fix, Improve Writing, Professional, Casual, Shorter, Longer, Translate, Custom Prompt" width="760">
</p>

### 4. Translate in place

Choose **Translate…**, pick a language and the text is replaced with the translation.

<p align="center">
  <img src="docs/images/demo-translate.gif" alt="Opening the menu, choosing Translate, picking Indonesian and getting the translated email" width="760">
</p>

## 🧰 Features

| Action | What it does |
| --- | --- |
| **Grammar Fix** | Corrects grammar, spelling and punctuation. This is the default for the Fix button. |
| **Improve Writing** | Improves clarity and flow while keeping your meaning and tone. |
| **Professional** | Rewrites in a polished, professional tone. |
| **Casual** | Rewrites in a natural, relaxed tone. |
| **Shorter** | Makes the text more concise. |
| **Longer** | Expands the text with helpful detail. |
| **Translate…** | English, Indonesian, Dutch, German, French, Spanish, Japanese, Chinese, Korean. |
| **Custom Prompt…** | Runs your own instruction, e.g. *"turn this into bullet points"*. |

**Supported fields:** `textarea`; `text`, `search`, `email`, `url` and `tel` inputs; `contenteditable`; and rich-text `role="textbox"` editors.

**Never touched:** password, OTP, credit-card, hidden, read-only and disabled fields.

## 🤖 AI providers

| Provider | Default base URL | Default model |
| --- | --- | --- |
| **OpenRouter** *(recommended)* | `https://openrouter.ai/api/v1` | `openai/gpt-5-mini` |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-4.1-mini` |
| **SumoPod** | `https://ai.sumopod.com/v1` | `gpt-4o-mini` (use any model your account offers) |
| **Anthropic (Claude)** | `https://api.anthropic.com` | `claude-opus-5-6` (or e.g. `claude-haiku-5-5` for speed and cost) |

**Custom (OpenAI-compatible):** choose a service and WriteMate fills in its base URL. You add the model name from that service's docs.

| Service | Base URL | API key |
| --- | --- | --- |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | Required |
| Groq | `https://api.groq.com/openai/v1` | Required |
| DeepSeek | `https://api.deepseek.com/v1` | Required |
| Mistral | `https://api.mistral.ai/v1` | Required |
| xAI (Grok) | `https://api.x.ai/v1` | Required |
| Together AI | `https://api.together.xyz/v1` | Required |
| Ollama (local) | `http://localhost:11434/v1` | Not needed |
| LM Studio (local) | `http://localhost:1234/v1` | Not needed |
| Other | Any OpenAI-compatible URL | Optional |

When you save a base URL on a host WriteMate hasn't used before, the browser asks you to allow it. Nothing else gets access.

> **Ollama:** start it with `OLLAMA_ORIGINS=chrome-extension://*,moz-extension://*` so it accepts requests from the extension. **LM Studio:** turn on CORS in the server settings.
>
> **Claude:** Claude Opus 5.6 needs your organization to allow 30-day data retention. Organizations with zero data retention can't call Claude from a browser extension.

🔒 Only the background script calls the AI provider. Your API key stays in the extension's local storage and is never exposed to the web pages you visit. Text is only sent to the provider you choose, and only when you run an action.

## ⚙️ Settings

Open them from the popup with **Open Settings**.

- **General:** enable or disable the extension, dark mode, show the floating button, button position.
- **Provider:** pick a provider and set its API key, model and (for OpenRouter, SumoPod and custom services) base URL. Only the selected provider's fields are shown.
- **Prompt settings:** default action and default translation language.
- **Ignored websites:** domains where the button never appears.
- **Keyboard shortcut:** <kbd>Alt</kbd> + <kbd>Enter</kbd>.

<details>
<summary><b>Screenshot of the settings page</b></summary>
<br>
<p align="center">
  <img src="docs/images/settings.png" alt="WriteMate settings page with a custom Groq provider selected" width="640">
</p>
</details>

## 🛠 Development

```bash
npm install
npm run build          # bundle content.js and background.js
npm run verify         # tests + manifest check
npm run build:chrome   # Chromium-ready copy in dist/chrome
```

**Run from source:**

- **Firefox:** in `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick this repo's `manifest.json`.
- **Chromium:** run `npm run build:chrome`, then **Load unpacked** on `dist/chrome`. You can load the repo root directly, but Chromium will warn about the Firefox-only manifest keys.

<details>
<summary><b>Project structure</b></summary>

```text
src/
  background.js            # message handling + provider calls (bundled into ./background.js)
  content/                 # floating UI, editable-field detection (bundled into content.js)
  providers/               # OpenAI, OpenRouter, SumoPod, Anthropic, OpenAI-compatible + presets
  services/                # AIService, PromptBuilder, Storage
  ui/                      # FloatingButton, ActionMenu, Popup
  popup/  options/  settings/
scripts/                   # build-chrome, release-notes, sync-version, validate-manifest
tests/                     # node --test suites
docs/images/               # README screenshots and GIFs
```

</details>

### Releasing

CI runs on every push to `main` and on pull requests. It checks that the committed `content.js` and `background.js` bundles are up to date, runs the tests and the manifest check, and builds the Chromium package.

```bash
npm version patch        # or minor / major: bumps package.json + manifest.json, commits, tags vX.Y.Z
git push --follow-tags
```

The tag starts the release workflow. It checks that the tag matches the manifest version, then publishes a GitHub Release with `writemate-firefox-X.Y.Z.zip` and `writemate-chrome-X.Y.Z.zip`. The release notes come from the commit messages since the previous tag (`feat:` → Features, `fix:` → Fixes). Run `npm run build` and commit `content.js` and `background.js` before bumping, or CI will fail.

## 📝 Notes

The original PRD considered reusing a ChatGPT web session. WriteMate uses official, API-compatible provider calls instead, because they're far more reliable inside an extension. Provider logic is isolated, so new providers are usually one preset entry or one small provider class.

## 📄 License

[MIT](LICENSE) © 2026 Ilham Yusuf Alghani
