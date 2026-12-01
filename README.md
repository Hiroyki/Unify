<div align="center">

<img src="build/icon.png" width="112" alt="Unify app icon">

# Unify

### Every chat app. One calm window.

Bring chats, social inboxes, email, work tools, AI assistants, and music together in one desktop app.

[![Release](https://img.shields.io/github/v/release/Hiroyki/Unify?style=for-the-badge&color=5e5ce6&label=release)](https://github.com/Hiroyki/Unify/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Hiroyki/Unify/total?style=for-the-badge&color=2997ff)](https://github.com/Hiroyki/Unify/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078d4.svg?style=for-the-badge&logo=windows11&logoColor=white)](#download)
[![Electron](https://img.shields.io/badge/Electron-45-47848f.svg?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![License](https://img.shields.io/badge/license-proprietary-lightgrey.svg?style=for-the-badge)](#license)
[![Stars](https://img.shields.io/github/stars/Hiroyki/Unify?style=flat-square&color=ffc94a&labelColor=1a1922)](https://github.com/Hiroyki/Unify/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/Hiroyki/Unify?style=flat-square&color=ff7a6b&labelColor=1a1922)](https://github.com/Hiroyki/Unify/commits/main)
[![Issues](https://img.shields.io/github/issues/Hiroyki/Unify?style=flat-square&color=b69cff&labelColor=1a1922)](https://github.com/Hiroyki/Unify/issues)

<a href="https://github.com/Hiroyki/Unify/releases/latest/download/Unify-Setup-0.1.0.exe"><img src="https://img.shields.io/badge/Download_for_Windows-0078d4?style=for-the-badge&logo=windows11&logoColor=white" height="42" alt="Download Unify for Windows"></a>

<sub>Windows x64 · installer wizard · choose your install folder</sub>

<br><br>

<img src="video/assets/ui/welcome.png" width="900" alt="Unify welcome screen with quick-start services">

| 💬 **Chats** | 📬 **Inbox** | 🧠 **AI** | 🎵 **Music** | 💤 **Less memory** |
| :---: | :---: | :---: | :---: | :---: |
| Switch between services | Keep work in one place | Your assistants nearby | Music without tab-hopping | Idle services sleep |

</div>

## Table of contents

- [What is Unify?](#what-is-unify)
- [Download](#download)
- [Features](#features)
- [Services](#services)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Build from source](#build-from-source)
- [Project structure](#project-structure)
- [Privacy and security](#privacy-and-security)
- [Known limitations](#known-limitations)
- [Contributing](#contributing)
- [License](#license)

## What is Unify?

Unify is a desktop shell for the web services you already use. Instead of keeping separate tabs open, add your services to one app and switch between them from a single sidebar.

Unify does not provide the services themselves. You sign in to each provider, and their websites run inside isolated persistent sessions in the app.

## Download

**Windows 10 or later, x64:** [Download Unify Setup](https://github.com/Hiroyki/Unify/releases/latest/download/Unify-Setup-0.1.0.exe) or browse [all releases](https://github.com/Hiroyki/Unify/releases).

The Windows installer has a guided setup, lets you choose an installation folder, and offers Start Menu and Desktop shortcuts.

macOS and Linux packaging targets are configured in the project, but release builds for those platforms are not available yet.

## Features

- **One sidebar for many services.** Add preset services or enter a custom website URL.
- **Quick switching.** Jump to a service with a keyboard shortcut, or move through the list with `Ctrl+Tab`.
- **Separate sign-ins.** Each service uses its own persistent browser session, so accounts and cookies remain separate.
- **Unread indicators.** Show supported unread counts or notification dots beside services.
- **Do Not Disturb.** Mute service notifications and audio with one toggle.
- **Automatic hibernation.** Inactive services can be unloaded after a configurable idle period. Services can be kept awake when needed.
- **Light and dark themes.** Choose the appearance that suits your workspace.
- **Command palette.** Search for app actions and services with `Ctrl+K`.
- **Tray and startup options.** Keep Unify available in the system tray and configure launch-at-login behavior from the app menu.
- **Multiple accounts.** Add the same website more than once to use separate sessions.

Notification counts and website behavior depend on each service. Some sites may restrict embedded browsers or change their web interface at any time.

## Services

Unify includes presets across chat, social, email, work, AI, and music:

| Category | Presets |
| --- | --- |
| Chat | WhatsApp, Telegram, Discord, Messenger, Google Messages |
| Social | Instagram, Facebook, Threads, X, LinkedIn, TikTok |
| Email | Gmail, Outlook, Yahoo Mail, Proton Mail |
| Work | Slack, Teams, Google Chat, Google Meet, Google Calendar, Notion, Trello, GitHub |
| AI | Claude, ChatGPT, Gemini |
| Music | Spotify, YouTube Music |

You can also add a custom service by providing its name and URL.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` | Open the command palette |
| `Ctrl+N` | Add a service |
| `Ctrl+1` to `Ctrl+9` | Open a service in the sidebar |
| `Ctrl+Tab` | Next service |
| `Ctrl+Shift+Tab` | Previous service |
| `Ctrl+Shift+M` | Toggle Do Not Disturb |
| `Ctrl+Shift+L` | Toggle light or dark theme |
| `Ctrl+R` | Reload the active service |
| `Ctrl+Shift+R` | Reload Unify |
| `Ctrl+Shift+U` | View memory usage |
| `Ctrl+Plus` / `Ctrl+Minus` / `Ctrl+0` | Zoom in / out / reset |
| `Ctrl+Q` | Quit Unify |

On macOS, Electron uses the `Command` key for `CmdOrCtrl` shortcuts. Native macOS builds are not currently released.

## Build from source

### Requirements

- Node.js and npm
- Windows, macOS, or Linux for development

### Run the app

```bash
git clone https://github.com/Hiroyki/Unify.git
cd Unify
npm install
npm start
```

### Package the Windows installer

```bash
npm run dist
```

The installer is written to `dist/`. The `dist` script creates the app icon and builds the Windows x64 NSIS installer.

The `package.json` also defines macOS DMG and Linux AppImage/DEB targets for x64 and arm64. Build those packages on their supported host platforms; they have not yet been published as releases.

## Project structure

| Path | Purpose |
| --- | --- |
| `main.js` | Electron main process, windows, menus, sessions, and tray |
| `renderer.js` | Service sidebar, webviews, command palette, and app interactions |
| `index.html` | Main application window |
| `styles.css`, `tiles.css`, `palette.css` | Application styling |
| `preload.js`, `webview-preload.js` | Restricted bridges between app and web content |
| `logo.js`, `build/` | Shared app logo and Windows icon assets |
| `video/` | Source assets and compositions for the product video |

## Privacy and security

- Service cookies and local storage are kept in separate persistent sessions on your device.
- Unify removes Electron identifiers from the user agent it presents to embedded websites.
- Web content runs without Node.js integration. The main app blocks navigation away from its own interface, and external windows are handled separately.
- Website sign-in and data handling remain subject to each provider's own policies.

## Known limitations

- Unify is currently distributed as a Windows x64 application. macOS and Linux targets are configured but not yet published.
- Some services may block embedded browsers, require additional sign-in steps, or behave differently from their standalone apps.
- Unread badges rely on information exposed by the service page and may not work for every site.
- Unify is an early release. Report reproducible problems through [GitHub Issues](https://github.com/Hiroyki/Unify/issues).

## Contributing

Bug reports and suggestions are welcome. Please open an [issue](https://github.com/Hiroyki/Unify/issues) with the affected service, steps to reproduce, and relevant screenshots or logs. Do not include passwords, session cookies, or other private account data.

## License

No license file is currently included. Until one is added, all rights are reserved and reuse is not granted by this repository.

---

<div align="center">

**Unify** · [Download](https://github.com/Hiroyki/Unify/releases) · [Report an issue](https://github.com/Hiroyki/Unify/issues)

<sub>Unify is not affiliated with WhatsApp, Google, Microsoft, Meta, Discord, Slack, or any other service listed above.</sub>

</div>
