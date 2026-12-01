<div align="center">

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/social-preview.png">
  <img src="docs/banner.svg" width="100%" alt="Unify: every chat app in one calm window">
</picture>

<br>

Bring chats, social inboxes, email, work tools, AI assistants, and music together in one desktop app.

[![Release](https://img.shields.io/github/v/release/Hiroyki/Unify?style=for-the-badge&color=5e5ce6&label=release)](https://github.com/Hiroyki/Unify/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Hiroyki/Unify/total?style=for-the-badge&color=2997ff)](https://github.com/Hiroyki/Unify/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-34c759.svg?style=for-the-badge)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-45-47848f.svg?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)

[![Windows](https://img.shields.io/badge/Windows-available-0078d4?style=flat-square&logo=windows11&logoColor=white)](#download)
[![macOS](https://img.shields.io/badge/macOS-coming_soon-555?style=flat-square&logo=apple&logoColor=white)](#download)
[![Linux](https://img.shields.io/badge/Linux-coming_soon-555?style=flat-square&logo=linux&logoColor=white)](#download)
[![CI](https://img.shields.io/github/actions/workflow/status/Hiroyki/Unify/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Hiroyki/Unify/actions/workflows/ci.yml)
[![Stars](https://img.shields.io/github/stars/Hiroyki/Unify?style=flat-square&color=ffc94a&labelColor=1a1922)](https://github.com/Hiroyki/Unify/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/Hiroyki/Unify?style=flat-square&color=ff7a6b&labelColor=1a1922)](https://github.com/Hiroyki/Unify/commits/main)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-b69cff?style=flat-square&labelColor=1a1922)](CONTRIBUTING.md)

<a href="https://github.com/Hiroyki/Unify/releases/latest/download/Unify-Setup-0.1.0.exe"><img src="https://img.shields.io/badge/Download_for_Windows-0078d4?style=for-the-badge&logo=windows11&logoColor=white" height="42" alt="Download Unify for Windows"></a>

<sub>Windows 10/11 x64 · free and open source · macOS and Linux coming soon</sub>

<br><br>

<a href="https://github.com/Hiroyki/Unify/releases/latest"><img src="docs/demo.gif" width="900" alt="Unify demo: one sidebar for every chat app, switching services and jumping with Ctrl+K"></a>

**One sidebar. Separate accounts. Zero tab chaos.**

<sub>If Unify saves you a few tabs, a ⭐ helps other people find it.</sub>

| 💬 **Chats** | 📬 **Inbox** | 🧠 **AI** | 🎵 **Music** | 💤 **Less memory** |
| :---: | :---: | :---: | :---: | :---: |
| Switch between services | Keep work in one place | Your assistants nearby | Music without tab-hopping | Idle services sleep |

</div>

## Table of contents

- [What is Unify?](#what-is-unify)
- [Download](#download)
- [Features](#features)
- [Screenshots](#screenshots)
- [Services](#services)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Build from source](#build-from-source)
- [Project structure](#project-structure)
- [Privacy and security](#privacy-and-security)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## What is Unify?

Unify is a desktop shell for the web services you already use. Instead of keeping separate tabs open, add your services to one app and switch between them from a single sidebar.

Unify does not provide the services themselves. You sign in to each provider, and their websites run inside isolated persistent sessions in the app.

## Download

| Platform | Status | Download |
| --- | --- | --- |
| 🪟 **Windows 10/11** (x64) | ✅ Available | [**Unify-Setup-0.1.0.exe**](https://github.com/Hiroyki/Unify/releases/latest/download/Unify-Setup-0.1.0.exe) |
| 🍎 **macOS** (Intel and Apple silicon) | 🚧 Coming soon | Not available |
| 🐧 **Linux** (AppImage and .deb) | 🚧 Coming soon | Not available |

The Windows installer has a guided setup, lets you choose an installation folder, and offers Start Menu and Desktop shortcuts. Browse [all releases](https://github.com/Hiroyki/Unify/releases) for older versions.

> **Want macOS or Linux sooner?** [Watch the repo](https://github.com/Hiroyki/Unify/subscription) for release notifications, or help test the builds (see [Contributing](CONTRIBUTING.md)).

> **Windows SmartScreen:** the installer is not code-signed yet, so Windows may show "Windows protected your PC". Choose **More info → Run anyway** to continue.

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

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="video/assets/ui/welcome.png" alt="Unify welcome screen in dark mode"><p align="center"><sub>Welcome screen, dark</sub></p></td>
    <td width="50%"><img src="video/assets/ui/welcome-light.png" alt="Unify welcome screen in light mode"><p align="center"><sub>Welcome screen, light</sub></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="video/assets/ui/palette.png" alt="Command palette opened with Ctrl+K"><p align="center"><sub>Command palette (<code>Ctrl+K</code>)</sub></p></td>
    <td width="50%"><img src="video/assets/ui/add.png" alt="Add a service dialog with presets"><p align="center"><sub>Add any service or custom URL</sub></p></td>
  </tr>
</table>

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

- Node.js 20 or later, and npm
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

macOS and Linux packages are coming soon. You can already try building them on their own host systems:

```bash
npm run dist:mac     # macOS DMG (x64 and arm64), on a Mac
npm run dist:linux   # AppImage and .deb (x64 and arm64), on Linux
```

These builds are not officially tested yet. If you try one, please [report what works and what breaks](https://github.com/Hiroyki/Unify/issues/new/choose).

### Check your changes

```bash
npm run check
```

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

- Unify is currently released for Windows x64 only. macOS and Linux builds are coming soon.
- Some services may block embedded browsers, require additional sign-in steps, or behave differently from their standalone apps.
- Unread badges rely on information exposed by the service page and may not work for every site.
- Unify is an early release. Report reproducible problems through [GitHub Issues](https://github.com/Hiroyki/Unify/issues).

## Roadmap

- [x] Windows installer
- [x] Command palette, hibernation, Do Not Disturb, multiple accounts
- [ ] 🍎 macOS build (Intel and Apple silicon), **coming soon**
- [ ] 🐧 Linux build (AppImage and .deb), **coming soon**
- [ ] Automatic updates
- [ ] Code-signed Windows installer
- [ ] Drag-and-drop service reordering and folders
- [ ] More service presets: [request one](https://github.com/Hiroyki/Unify/issues/new?template=service_request.yml)

Have an idea? [Open a feature request](https://github.com/Hiroyki/Unify/issues/new?template=feature_request.yml).

## Contributing

Contributions are welcome. Read the [contributing guide](CONTRIBUTING.md) to get started, and use the issue forms to [report a bug](https://github.com/Hiroyki/Unify/issues/new?template=bug_report.yml), [request a service](https://github.com/Hiroyki/Unify/issues/new?template=service_request.yml), or [suggest a feature](https://github.com/Hiroyki/Unify/issues/new?template=feature_request.yml). Do not include passwords, session cookies, or other private account data.

Found a security problem? Please report it privately; see [SECURITY.md](SECURITY.md).

## Project activity

<div align="center">

[![Unify activity graph](https://github-readme-activity-graph.vercel.app/graph?username=Hiroyki&repo=Unify&bg_color=080b16&color=aeb8d7&line=6d74ff&point=ff5575&area=true&hide_border=true&custom_title=Unify%20development%20activity)](https://github.com/Hiroyki/Unify/graphs/contributors)

<a href="https://star-history.com/#Hiroyki/Unify&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Hiroyki/Unify&type=Date&theme=dark">
    <img src="https://api.star-history.com/svg?repos=Hiroyki/Unify&type=Date" width="600" alt="Unify star history chart">
  </picture>
</a>

</div>

## License

Unify is released under the [MIT License](LICENSE).

The intro video in `video/` uses third-party music, sound effects, and fonts under their own licenses; see [video/CREDITS.md](video/CREDITS.md). Service names and logos belong to their owners.

---

<div align="center">

**Unify** · [Download](https://github.com/Hiroyki/Unify/releases) · [Report an issue](https://github.com/Hiroyki/Unify/issues) · [Contribute](CONTRIBUTING.md)

Made with 💙 by [Hiroyki](https://github.com/Hiroyki)

<sub>Unify is not affiliated with WhatsApp, Google, Microsoft, Meta, Discord, Slack, or any other service listed above.</sub>

</div>
