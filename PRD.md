# PRD — Firefox Writing Assistant Extension

**Version:** 1.0
**Status:** Draft
**Author:** Ilham Yusuf
**Date:** July 3, 2026

---

# Product Requirements Document

## 1. Overview

### Product Name

**WriteMate** (Working Title)

### Summary

WriteMate is a Firefox browser extension that helps users improve their writing directly inside any text input on the web.

Whenever a user is typing in a textarea, input, or rich text editor, a small floating action button appears beside the field. Clicking the button opens a lightweight popup that allows the user to:

* Fix grammar
* Improve writing
* Rewrite professionally
* Rewrite casually
* Shorten text
* Expand text
* Translate to another language

The extension uses ChatGPT as the AI engine. The user authenticates with their ChatGPT account (Plus/Pro/Enterprise). The extension should reuse the existing ChatGPT login whenever possible instead of requiring an OpenAI API key.

The goal is to make AI writing assistance available everywhere without switching tabs.

---

# 2. Problem Statement

People constantly switch between:

* Gmail
* Slack
* Discord
* LinkedIn
* Jira
* GitHub
* WordPress
* Notion
* ChatGPT

to correct grammar or translate text.

This workflow is slow because users must:

1. Copy text
2. Open ChatGPT
3. Paste text
4. Wait
5. Copy result
6. Paste back

The extension removes these steps.

---

# 3. Goals

### Primary Goals

* Improve grammar
* Fix spelling
* Improve wording
* Translate text
* Keep formatting whenever possible
* One-click replacement

### Secondary Goals

* Fast response (<5 seconds)
* Works on almost every website
* Native feeling
* Minimal UI

---

# 4. Non Goals

Version 1 will NOT include:

* AI autocomplete
* Full document editing
* Voice input
* OCR
* PDF editing
* Team collaboration
* Prompt marketplace

---

# 5. Target Users

### Primary

* Developers
* Designers
* Product Managers
* Customer Support
* Students
* Content Writers

### Secondary

Anyone writing online.

---

# 6. User Stories

### Grammar Fix

As a user,

I want to click one button,

so that my grammar becomes correct.

---

### Translation

As a user,

I want to translate my text,

so I can communicate with international clients.

---

### Improve Writing

As a user,

I want AI to rewrite my text professionally,

so I sound more natural.

---

### Replace Text

As a user,

I want one-click replace,

so I don't need to copy-paste.

---

# 7. Functional Requirements

## FR-1 Detect Editable Fields

The extension should detect:

* textarea
* input[type=text]
* input[type=search]
* input[type=email]
* contenteditable
* TinyMCE
* CKEditor
* ProseMirror
* Slate
* Quill
* Tiptap

---

## FR-2 Floating Action Button

When the field is focused:

Show floating icon.

Example:

```
 ------------------------
|                        |
| Hello wrld             |
|                        |
 ------------------------
                    [AI]
```

Requirements

* always visible
* draggable (future)
* not block typing
* auto hide when field loses focus

---

## FR-3 Popup

Clicking AI button opens popup.

```
 ------------------------------
 Grammar Assistant

 Improve Writing

 Grammar Fix

 Professional

 Casual

 Shorter

 Longer

 Translate

 ------------------------------

 Output Preview

 [ Replace ]
 [ Copy ]
```

---

## FR-4 Detect Language

Automatically detect input language.

Example

Input

```
Hallo i hope you are oke
```

Detected

```
English
```

---

Input

```
Halo apa kabar
```

Detected

```
Indonesian
```

---

# FR-5 Translation

Supported initially:

* English
* Indonesian
* Dutch
* German
* French
* Spanish
* Japanese
* Korean
* Chinese

User chooses target language.

---

# FR-6 Writing Modes

## Grammar Fix

Only fix:

* grammar
* punctuation
* spelling

Do not change tone.

---

## Improve Writing

Improve:

* wording
* readability
* grammar

---

## Professional

Example

Input

```
Can u check this?
```

Output

```
Could you please check this?
```

---

## Casual

Input

```
Could you please review this?
```

Output

```
Can you check this?
```

---

## Shorter

Reduce length.

---

## Longer

Expand naturally.

---

## Explain

Explain what changed.

---

## Custom Prompt

User enters:

```
Rewrite like Steve Jobs.
```

---

# FR-7 Preview

Before replacing:

Show diff.

```
Original

Hello wrld

↓

Suggestion

Hello world.
```

---

# FR-8 Replace

Buttons

```
Replace

Copy

Cancel
```

Replace updates original input.

---

# FR-9 Undo

User can undo.

Shortcut

```
Ctrl + Z
```

should still work.

---

# FR-10 Keyboard Shortcut

Default

```
Alt + Enter
```

Opens assistant.

Customizable later.

---

# 8. Authentication

## Option A (Preferred)

Reuse ChatGPT login.

Requirements

* Detect active ChatGPT session
* Use existing authentication
* No API key needed

---

## Option B

OpenAI API Key

User pastes API key.

---

# 9. AI Prompt Templates

## Grammar

```
Fix grammar only.

Do not change tone.

Return only corrected text.
```

---

Improve

```
Improve readability.

Keep original meaning.

Return only improved text.
```

---

Professional

```
Rewrite professionally.

Return only rewritten text.
```

---

Translation

```
Translate to Dutch.

Return only translated text.
```

---

# 10. UI

## Floating Button

```
○ AI
```

States

* idle
* hover
* loading
* success
* error

---

Popup

```
 -------------------------

 Grammar Assistant

 [Grammar]

 [Professional]

 [Casual]

 [Translate]

 -------------------------

 Preview

 -------------------------

 Replace

 Copy

 -------------------------
```

---

Dark Mode

Supported.

---

# 11. Settings

User can configure:

Theme

* Auto
* Light
* Dark

Button Position

* Left
* Right

Languages

Default translation language

Enable

* Grammar
* Translation
* Rewrite

---

# 12. Performance

Popup

<100ms

AI request

Target

<5 seconds

DOM observers

Minimal CPU usage

Memory

<30MB

---

# 13. Browser Support

Version 1

* Firefox

Future

* Zen Browser
* Floorp
* LibreWolf
* Chromium
* Brave
* Edge
* Arc

---

# 14. Permissions

Required

```
activeTab

storage

scripting
```

Optional

```
clipboardWrite
```

Avoid requesting unnecessary permissions.

---

# 15. Error Handling

No internet

```
Unable to contact ChatGPT.
```

Session expired

```
Please sign in again.
```

Unsupported website

```
Editing isn't supported on this page.
```

Rate limited

```
Please wait before trying again.
```

---

# 16. Privacy

* No text stored permanently.
* Only send text after user explicitly clicks the AI button.
* Never collect passwords.
* Ignore:

  * password inputs
  * credit card fields
  * OTP fields
  * hidden inputs
* Process text in memory only.
* User can disable the extension on specific domains.

---

# 17. Edge Cases

Support:

* Gmail composer
* Outlook Web
* Slack
* Discord
* Notion
* WordPress editor
* GitHub comments
* Jira
* Linear
* Google Docs (best effort)
* Facebook posts
* LinkedIn posts

---

# 18. Technical Architecture

```
Browser Extension
│
├── Content Script
│     ├── Detect editable fields
│     ├── Inject AI button
│     ├── Replace text
│
├── Background Script
│     ├── Authentication
│     ├── Messaging
│     └── Request handling
│
├── Popup UI
│     ├── Writing actions
│     ├── Preview
│     └── Settings
│
└── AI Provider Layer
      ├── ChatGPT Web (preferred if technically feasible)
      ├── OpenAI API (fallback)
      └── Future: Local LLM/Ollama
```

---

# 19. Technical Risks

The biggest product risk is authentication. ChatGPT Plus does **not** provide an official browser-extension API that allows third-party extensions to reuse the user's web session. Browser security also prevents extensions from freely accessing authentication cookies for websites like ChatGPT. Depending on implementation details, integrating with the ChatGPT website may be fragile and could break whenever the site changes or violate the service's terms.

To make the product reliable, the architecture should abstract the AI provider behind a common interface. This allows swapping providers without changing the extension UI.

Recommended provider priority:

1. **Official OpenAI Responses API** (recommended for production)
2. **Self-hosted local models** (Ollama, LM Studio)
3. **Other providers** (Anthropic, Gemini, OpenRouter)
4. ChatGPT web automation only as an experimental prototype, not a production dependency.

---

# 20. Future Enhancements

* AI autocomplete while typing
* Tone presets (Friendly, CEO, Sales, Technical)
* Prompt library
* Favorites
* Multi-language auto-translation
* Grammar suggestions without clicking
* Offline mode using local LLMs (Ollama)
* Team prompt synchronization
* Writing history
* Diff view with inline highlights
* Support for image OCR and PDF text rewriting
* Per-site writing profiles
* Custom keyboard shortcuts
* Native support for Firefox-based browsers like Zen Browser and LibreWolf
