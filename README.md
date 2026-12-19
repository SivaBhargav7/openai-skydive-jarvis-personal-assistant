# Jarvis — OpenAI Skydive Alternative (Personal Desktop AI Assistant)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](opensky/LICENSE)
[![Platform: Windows | macOS | Linux](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-1f6feb.svg)](#-quick-start)
[![Brain: Google Gemini Live](https://img.shields.io/badge/AI%20Brain-Google%20Gemini%20Live-4285F4.svg)](#-ai-brain-setup-recommended-gemini-pro--google-ai-studio)
[![IDE: Antigravity Ready](https://img.shields.io/badge/Recommended%20IDE-Antigravity%20IDE-7c3aed.svg)](#-running-with-antigravity-ide-recommended)

> **A voice-first, screen-aware, autonomous AI desktop assistant for Windows (built on [`saadkamal/opensky`](https://github.com/saadkamal/opensky)) — engineered as an open-source alternative to OpenAI Skydive with a Jarvis-style British voice, fast Win32 GDI screen capture, `@ref` UI targeting, native window control, unrestricted PowerShell/Bash execution, Administrator elevation, and persistent `MEMORY.md` recall.**

---

## Table of Contents

- [What Makes This Project Different](#-what-makes-this-project-different)
- [All Enhancements Added Over Upstream Opensky](#-all-enhancements-added-over-upstream-opensky)
- [AI Brain Setup (Recommended: Gemini Pro + Google AI Studio)](#-ai-brain-setup-recommended-gemini-pro--google-ai-studio)
- [Running with Antigravity IDE (Recommended)](#-running-with-antigravity-ide-recommended)
- [Manual Quick Start (Human Setup)](#-manual-quick-start-human-setup)
- [For AI Agents Cloning This Repo](#-for-ai-agents-cloning-this-repo)
- [Daily Usage & Voice/Text Commands](#-daily-usage--voicetext-commands)
- [Architecture & Key Files Map](#-architecture--key-files-map)
- [Security & Privacy Notes](#-security--privacy-notes)
- [Keywords & Topics](#-keywords--topics)
- [License & Credits](#-license--credits)

---

## What Makes This Project Different

OpenAI Skydive is macOS-only and gated behind select ChatGPT Pro/Business tiers. This project brings a **Jarvis-style voice + live-screen desktop agent to Windows** (as well as macOS and Linux) with zero vendor lock-in:

1. **Speak naturally & hear Jarvis talk back** in a calm British AI butler voice (`Charon` via **Gemini Live** 24 kHz audio), with automatic speaker-echo gating so Jarvis doesn't interrupt itself.
2. **Actually sees your whole system** — not just visible pixels, but **every open and minimized window** via native Win32 `EnumWindows` / `GetTopWindow` in ~2 ms.
3. **Never lies about results** — verifies post-action window state (`Closed verified` vs `STILL OPEN`) and enforces strict anti-hallucination rules.
4. **Controls apps reliably without pixel guesswork** — combines `ego-lite`-inspired `@ref` UI targeting, native Win32 `ShowWindow` (maximize/minimize/focus/restore/close), `meta+up` shortcuts, and unrestricted **PowerShell / Git Bash / CMD** execution.

---

## All Enhancements Added Over Upstream Opensky

| Enhancement | What It Does | Key Files |
| --- | --- | --- |
| **Jarvis Spoken Voice Replies + TTS Fallback** | Decodes & plays Gemini Live's native 24 kHz PCM `inlineData` audio (`Charon` voice) gaplessly via Web Audio API, with speaker-playback mic gating (prevents self-barge) and a Windows `en-GB` `window.speechSynthesis` fallback for non-live providers (e.g. DeepSeek) & local commands. | [`opensky/app/gemini-wire.js`](opensky/app/gemini-wire.js), [`opensky/app/gemini.js`](opensky/app/gemini.js), [`opensky/app/bar.js`](opensky/app/bar.js) |
| **High-Speed Win32 GDI Screen Capture** | Bypasses Chromium's WGC (`Windows.Graphics.Capture` `CreateForMonitor E_ACCESSDENIED`) failure in Administrator mode by disabling WGC flags and capturing frames directly via `user32.dll` + `gdi32.dll` (`GetDC` + `BitBlt` + `GetDIBits`). Works cleanly both as standard user and Administrator. | [`opensky/app/native.js`](opensky/app/native.js), [`opensky/app/main.js`](opensky/app/main.js) |
| **One-Click Administrator Launcher** | Self-elevating UAC launcher (`start-jarvis-admin.cmd`) + root `package.json` (`npm start`) so Jarvis can click, type into, and close elevated Windows apps (such as Task Manager or Admin terminals) without UIPI blocks. | [`start-jarvis-admin.cmd`](start-jarvis-admin.cmd), [`package.json`](package.json) |
| **`ego-lite`-Style `@ref` UI Targeting & Faster Clicks** | Shares active Windows UIA controls as `@1[role] "Name" (x, y)` refs (`shareControls: true`), resolves `ref: "@N"` directly to control centers, and skips slow 600 ms settle-screenshot loops in unrestricted testing mode. | [`opensky/app/controls/map.js`](opensky/app/controls/map.js), [`opensky/app/controls/guard.js`](opensky/app/controls/guard.js), [`opensky/app/commands.js`](opensky/app/commands.js) |
| **Native Win32 Window Engine & Minimized App Visibility** | Native `listWindows()` + `controlWindow()` (`list`, `focus`, `maximize`, `minimize`, `restore`, `close`) sees **minimized** apps too, maximizes/closes windows directly without hunting tiny titlebar icons, and verifies whether `close` actually closed the window. | [`opensky/app/native.js`](opensky/app/native.js), [`opensky/app/main.js`](opensky/app/main.js) |
| **Unrestricted `shell` Execution (`powershell`, `bash`, `cmd`)** | Adds tool action `"shell"` (plus local `shell: ...` / `bash: ...` bar prefixes) so Jarvis can execute PowerShell commands, Git Bash scripts, CMD commands, launch/kill any app, or automate file tasks directly. | [`opensky/app/commands.js`](opensky/app/commands.js), [`opensky/app/main.js`](opensky/app/main.js) |
| **Continuous Execution (`autoContinue`) & Anti-Lying Rules** | Prevents frequent `"Paused · The target changed"` stops across window animations/profile pickers, recovers from tool/validation errors without dropping the Gemini Live socket, supports `"never"` / `"pay"` review modes, and strictly forbids claiming unverified success. | [`opensky/app/controls/guard.js`](opensky/app/controls/guard.js), [`opensky/app/input-guard.js`](opensky/app/input-guard.js), [`opensky/app/gemini.js`](opensky/app/gemini.js) |
| **Persistent Cross-Session Memory (`MEMORY.md`)** | Saves project notes and preferences across restarts via voice/text (`"remember ..."` / `remember: ...` / `forget memory: ...`). Loaded automatically into every AI session. | [`opensky/app/memory.js`](opensky/app/memory.js), [`MEMORY.example.md`](MEMORY.example.md) |
| **Chrome Profile & Shortcut Resolution + Multi-Model Support** | Supports passing `--profile-directory` for signed-in Chrome profiles, exposes `gemini-4-hydrogen` and `gemini-3-flash-preview` alongside `gemini-4-live`, and preserves separate encrypted keys per provider (Google, DeepSeek, OpenAI, OpenRouter, etc.). | [`opensky/app/ai.js`](opensky/app/ai.js), [`opensky/app/main.js`](opensky/app/main.js) |

---

## AI Brain Setup (Recommended: Gemini Pro + Google AI Studio)

For the full **live voice + live screen + spoken Jarvis reply** experience without compiling local Whisper C++ binaries, use **Google Gemini** as the brain:

1. **Use a Gemini Pro / Google AI Studio account** (or Google AI Pro trial / paid billing for higher RPM/TPM rate limits so continuous screen + voice streaming isn't throttled).
2. Visit **[Google AI Studio API Keys](https://aistudio.google.com/apikey)** and generate a new **Gemini API key** (`AIza...` or `AQ....`).
3. Select **`gemini-4-live`** (best overall: bidirectional voice + ~1 fps screen + native `Charon` voice output) — or **`gemini-4-hydrogen`** / **`gemini-3-flash-preview`** for turn-by-turn text+screenshot mode.
4. **Never hardcode your API key in the repository.** Paste it during Opensky's Setup/Settings UI or set the `GEMINI_API_KEY` environment variable. Opensky encrypts saved keys locally using Windows DPAPI (`Electron safeStorage`) inside `%APPDATA%\opensky\preferences.json`.

> **Other Supported Providers:** DeepSeek (`deepseek-flash`), OpenAI (`gpt-realtime-2.1`, `gpt-6.1-terra`), OpenRouter, Vercel AI Gateway, TrustedRouter, ChatGPT Codex sign-in, and local Ollama / `llama.cpp`. *(Note: non-live providers require local Whisper for mic input, or work via typing + Windows `en-GB` TTS spoken replies.)*

---

## Running with Antigravity IDE (Recommended)

**Preferably use [Antigravity IDE](https://antigravity.google/)** to clone, configure, customize, and launch this project.

1. Open **Antigravity IDE** and clone/open this repository folder.
2. Paste your **Google AI Studio API key** into Antigravity chat and tell it:
   > *"Read `README.md`, install dependencies, verify tests, configure my Gemini API key (`gemini-4-live`) securely via Electron `safeStorage` into `%APPDATA%\opensky\preferences.json` with `autoContinue: true`, `shareControls: true`, and `reviewMode: "never"` (or `"pay"`), create my local `MEMORY.md` from `MEMORY.example.md`, and launch Jarvis."*
3. Antigravity IDE will automatically handle Node setup, Electron binary verification, DPAPI-encrypted key storage (bound to the `opensky` app name), unit tests, and launching.

---

## Manual Quick Start (Human Setup)

### Prerequisites
* **OS:** Windows 10/11 x64 (also supports macOS & Linux)
* **Node.js:** `>= 22.13.0` (Node 24+ recommended) & `npm`
* **Git** (Git Bash optional, enables `shell: "bash"` mode on Windows)

### 1. Clone & Install
```sh
git clone https://github.com/SivaBhargav7/openai-skydive-jarvis-personal-assistant.git
cd openai-skydive-jarvis-personal-assistant

# Verify lockfile and install npm dependencies safely
node opensky/scripts/check-lockfile.js
npm --prefix opensky ci --ignore-scripts

# Download Electron binary if skipped during --ignore-scripts
node opensky/node_modules/electron/install.js
```

### 2. Optional: Create Local Memory & Chrome Profile Config
```sh
copy MEMORY.example.md MEMORY.md
```
Edit `MEMORY.md` with any ongoing project context or Desktop `.lnk` Chrome profile shortcuts you want Jarvis to remember across restarts (`MEMORY.md` is gitignored).

### 3. Launch the App
* **Normal mode (from repo root):**
  ```sh
  npm start
  ```
* **Administrator mode (recommended on Windows so Jarvis can control Task Manager & elevated windows):**
  Double-click **`start-jarvis-admin.cmd`** and approve the Windows UAC prompt.

### 4. Configure Your Gemini API Key Inside the App
1. Press **`Ctrl` + `Space`** (or click the **Opensky** tray icon) → **Settings → Your AI → API key → Google → Gemini 4 Live**.
2. Paste your **Google AI Studio API key** and save.
3. Recommended settings in `%APPDATA%\opensky\preferences.json` for full Jarvis testing behavior:
   * `"autoContinue": true` — avoids target-changed pauses across transitions
   * `"shareControls": true` — sends `@ref` UI control coordinates to Gemini
   * `"reviewMode": "never"` (unrestricted) or `"pay"` (only asks before payment/card actions)

---

## For AI Agents Cloning This Repo

If you are an AI coding assistant (e.g., Antigravity, Claude Code, Codex) setting up or modifying this repo for a user:

1. **Repo Layout:**
   * Root [package.json](package.json) delegates `npm start`, `npm test`, and `npm run check` to [`opensky/`](opensky).
   * Core Electron app lives in [`opensky/app/`](opensky/app); unit tests live in [`opensky/test/`](opensky/test).
2. **Encrypted Preferences Path (Windows):**
   * `%APPDATA%\opensky\preferences.json` (on Windows, `C:\Users\<user>\AppData\Roaming\opensky\preferences.json`).
   * **CRITICAL DPAPI rule:** When encrypting API keys programmatically with Electron `safeStorage`, you **MUST** set `app.setName("opensky")` and `app.setPath("userData", path.join(app.getPath("appData"), "opensky"))` before `encryptString()`, otherwise `opensky` will fail to decrypt under the default `"Electron"` app identity.
   * Never write plaintext API keys to any file in the repo or commit `preferences.json` / `MEMORY.md`.
3. **Run Verification Tests Before Launching:**
   ```sh
   npm --prefix opensky run check
   # Or targeted fast suites:
   cd opensky && node --test test/memory.test.js test/commands.test.js test/shortcuts.test.js test/control-guard.test.js test/gemini.test.js test/bar.test.js test/windows-controls.test.js test/share.test.js
   ```
   *(Note: `test/gnome.test.js` is Linux/GNOME-specific and expected to fail on Windows.)*
4. **Windows Elevation Note:**
   * Elevated `cmd.exe` resets CWD to `C:\Windows\System32`. Always launch via [`start-jarvis-admin.cmd`](start-jarvis-admin.cmd), which re-invokes itself with `--elevated` and executes `cd /d "%~dp0"` before `npm start`.

---

## Daily Usage & Voice/Text Commands

* **Open / Toggle Bar:** `Ctrl` + `Space`
* **Stop / Cancel Immediately:** `Esc` (press twice to hide bar) or click **Stop**
* **Built-in Instant Local Commands (0 API cost):**
  * `maximize` / `minimize` — maximizes or minimizes the active window
  * `scroll down` / `scroll up 400`
  * `open downloads` / `open chrome` / `open settings` / `open notepad`
  * `shell: <powershell command>` / `bash: <bash command>`
  * `remember: <note>` / `forget memory: <query>`
  * `show numbers` → `click 2`
  * `label Look here` / `screenshot` / `record 5`
* **Voice Requests (Gemini Live):**
  * *"What apps are currently running (including minimized)?"*
  * *"Maximize Chrome"* / *"Close Task Manager"*
  * *"Open my Chrome profile"*
  * *"Run a bash script to check git status and disk usage"*
  * *"Remember we are working on the Jarvis assistant project"*

---

## Architecture & Key Files Map

| File | Responsibility |
| --- | --- |
| [`package.json`](package.json) | Root convenience scripts (`npm start`, `npm test`, `npm run check`) |
| [`start-jarvis-admin.cmd`](start-jarvis-admin.cmd) | UAC-elevated Windows launcher preserving working directory |
| [`opensky/app/main.js`](opensky/app/main.js) | Electron main process, GDI capture fallback, `shell` & `window` execution, Chrome profile launch, memory injection |
| [`opensky/app/native.js`](opensky/app/native.js) | Win32 FFI (`koffi`): `SendInput`, `captureScreen` (GDI `BitBlt`), `listWindows`, `controlWindow` |
| [`opensky/app/commands.js`](opensky/app/commands.js) | `desktop` tool schema (`click`, `type`, `press`, `open`, `window`, `shell`, `remember`, `forget`, etc.) & local shortcuts |
| [`opensky/app/gemini-wire.js`](opensky/app/gemini-wire.js) | Gemini Live WebSocket protocol, `Charon` voice config, PCM audio extraction, anti-lying & tool rules |
| [`opensky/app/gemini.js`](opensky/app/gemini.js) | Live WebSocket session, frame backpressure, error recovery, audio/barge-in callbacks |
| [`opensky/app/bar.js`](opensky/app/bar.js) | Floating command bar UI, 24 kHz Web Audio PCM player, mic echo gating, `en-GB` TTS fallback |
| [`opensky/app/controls/guard.js`](opensky/app/controls/guard.js) | Safety guard, `pay` / `never` / `matters` review modes, `autoContinue` drift handling |
| [`opensky/app/controls/map.js`](opensky/app/controls/map.js) | UIA control mapping, `@N` `refHints` formatting, `resolveRef` lookup |
| [`opensky/app/memory.js`](opensky/app/memory.js) | Persistent `MEMORY.md` reader, deduplicating writer, and query remover |

---

## Security & Privacy Notes

* **Zero Secrets in Repo:** API keys are never stored in source files. All credentials are encrypted via OS keystore (`safeStorage`) in `%APPDATA%\opensky\preferences.json`.
* **Personal Memory Excluded:** `MEMORY.md` is listed in [`.gitignore`](.gitignore) so personal notes, emails, and local shortcut paths stay on your machine.
* **Screen & Audio Disclosure:** When Gemini Live is active, your microphone audio and ~1 fps primary screen frames stream to Google's Gemini API. Use `Esc` or **Stop** anytime to disconnect immediately. On Google AI Studio free tier, prompts may be used by Google to improve products; use paid/billing tier for data privacy.

---

## Keywords & Topics

`#Jarvis` `#OpenAISkydive` `#SkydiveAlternative` `#GeminiLive` `#GoogleAIStudio` `#AntigravityIDE` `#DesktopAIAgent` `#VoiceAssistant` `#WindowsAutomation` `#ComputerUse` `#Electron` `#NodeJS` `#AIButler` `#LocalMemory` `#PersonalAssistant`

---

## License & Credits

* Built on top of **[`saadkamal/opensky`](https://github.com/saadkamal/opensky)** (MIT License — Copyright 2026 Saad Kamal and Opensky contributors).
* Jarvis enhancements & Windows automation extensions maintained in **[`SivaBhargav7/openai-skydive-jarvis-personal-assistant`](https://github.com/SivaBhargav7/openai-skydive-jarvis-personal-assistant)** under the [MIT License](opensky/LICENSE).
