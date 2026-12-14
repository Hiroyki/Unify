# Changelog

All notable changes to Unify are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Coming soon
- Notarized macOS build.
- Linux builds (AppImage and .deb).

## [0.1.6] - 2026-12-14

### Fixed
- **YouTube Music and YouTube refusing to play ("Something went wrong").** Some ad-block filters swap a Google ad script for a harmless stand-in, and YouTube checks that stand-in to spot ad blockers. Unify's stand-ins were rejected by the browser engine, so YouTube saw a blocked script and could refuse to play every song. The stand-ins now load properly. This also fixes the same kind of breakage on any other service with the ad blocker on.
- **YouTube looked like an unusual browser.** Passkeys are switched off inside services to stop Windows security-key pop-ups; on YouTube this made Unify look unlike a normal Chrome to its player checks. They are now left alone on YouTube (Google sign-in pages still have them off).

## [0.1.5] - 2026-12-09

### Fixed
- **Screen sharing in calls.** Sharing your screen in Google Meet, Teams, Discord, Slack or WhatsApp failed with "Not supported". Unify now asks which screen or window to share (on macOS 15+ the system picker), and on Windows can include the computer's sound.
- **Newly added services opened without their extensions.** A service you just added (YouTube, YouTube Music, WhatsApp) loaded before its ad blocker or WAIncognito was attached, so YouTube showed ads until the next restart. The page now waits for them, also after you change a service's address.
- **Service list lost after a power cut.** A crash or forced shutdown while saving could leave an empty settings file, so Unify started with no services and every login looked gone. Settings are now written safely, and a backup of the last good service list is restored automatically (logins are kept).
- **Updating while Unify sits in the tray.** The installer closes the app to update it; a hidden Unify only hid itself again and was then force-killed. It now quits properly, saving logins and chats first.
- Pages can only open other apps through known links (mail, phone, Zoom, Teams, Slack, Discord, Telegram, WhatsApp, Spotify and similar), never `file:` or Windows system protocols.

## [0.1.4] - 2026-12-09

### Fixed
- **Logins lost after an update or restart.** Chromium saves new cookies to disk only every 30 seconds, so closing Unify (by the updater, a shutdown, or Quit) right after signing in could sign you out again. Unify now saves every service's cookies when its window loses focus or hides, and before it quits. Updating keeps all your services, logins and chat data: nothing is deleted.
- **Telegram unread badges.** Telegram Web reports its unread count through the Badging API, not the page title, so Unify never showed a count for it. Unify now picks that count up for the sidebar, the taskbar overlay and the Dock.
- **Wrong Telegram counts.** Telegram puts the open chat's name in the title, so a chat named "Team (2)" showed as 2 unread. A service's own badge count now wins over the title.
- **macOS Dock badge overwritten.** A service calling `navigator.setAppBadge` (Telegram does) replaced Unify's total on the Dock and cleared it when that one service was read. Services can no longer set the app badge directly.
- **Chat notifications stopping after 10 minutes.** Chat apps (WhatsApp, Telegram, Discord, Slack, Messenger, Google Messages, Google Chat, Teams) went to sleep when unused and stopped delivering notifications. They now start as Always Active; switch it off per service from the right-click menu. Services you already switched yourself keep your choice.
- **Slow first load of every service.** All services waited for the ad blocker's filter-list download (up to 10 s, or forever on a stalled connection). Each service now waits only for its own extensions, and the download times out after 30 s.
- Unread counts with separators in the title, like "(1,234)", are read correctly.
- Sidebar icons no longer flicker and rewrite the config file each time an app swaps its favicon to show unread state; editing a service's URL now refreshes its icon.
- "Try again" on a page that failed to load shows the loading screen again.
- Right-click "Open Link in Browser" only opens web and mail links (no `file:` or other app protocols).
- Right-click menus in call and sign-in popups open over that popup instead of the main window.
- Zoom in also works with Ctrl/⌘ and the "+" key and the numpad.

### Changed
- Electron 45.6.2 (security and stability fixes).

## [0.1.3] - 2026-12-01

### Fixed
- Google sign-in (Gmail and other Google services) no longer stops at "Couldn't sign you in: This browser or app may not be secure". On accounts.google.com only, Unify sends its user agent without the Chrome token and without client-hint headers.
- YouTube ad blocking: the document-start scriptlets were never delivered (the sync IPC reply was sent empty), and once delivered they collided in the page's global scope and stalled YouTube on its loading skeleton. Each scriptlet now runs in its own scope; ads are removed and the player loads normally.

## 0.1.2 - 2026-12-01

### Added
- **macOS release** for Apple silicon and Intel (DMG and zip, macOS 12+): traffic-light title bar, ⌘ shortcuts (service cycling stays on Ctrl+Tab), Mac app menu and Window menu, unread badge and bounce in the Dock, Dock menu, closing the window keeps Unify running in the Dock, Open at Login, and macOS microphone/camera prompts for calls. Ad-hoc signed, not notarized yet.
- WAIncognito bundled for WhatsApp services (hide read receipts, online and typing status). On by default; switch it per service from the right-click menu. Its settings are in WhatsApp's chat-list header.
- Built-in ad blocker (Ghostery engine, same filter lists as uBlock Origin), on by default for YouTube and YouTube Music and switchable per service from the right-click menu. YouTube's ad-removal scriptlets run at document start, before the page's own scripts.
- Mac app icon on Apple's icon grid (`build/icon-mac.png`, generated by `npm run icon`).
- Release workflow builds the macOS DMGs and zips next to the Windows installer.

### Fixed
- WhatsApp calls: call windows the page opens itself (blank or same-site popups) now open inside Unify, in the service's own session, instead of being blocked.
- The ad blocker and WAIncognito apply from the very first page load of a newly added service.

### Changed
- App sources moved into `src/main`, `src/renderer` and `src/extensions`.

## 0.1.1 - 2026-12-01

### Fixed
- Disabled embedded WebAuthn requests so Google and other services fall back to password sign-in instead of opening an unexpected Windows Security hardware-key prompt.

### Added
- MIT license, contribution guide, issue templates, and CI checks.
- `npm run check`, `npm run dist:mac`, and `npm run dist:linux` scripts.

## 0.1.0 - 2026-12-01

First public release, for Windows 10 and 11 (x64).

### Added
- One sidebar for 28 preset services across chat, social, email, work, AI, and music, plus custom URLs.
- Separate persistent sessions per service, so you can add the same site more than once.
- Command palette (`Ctrl+K`) and keyboard switching (`Ctrl+1` to `Ctrl+9`, `Ctrl+Tab`).
- Unread badges, Do Not Disturb, and automatic hibernation of idle services.
- Light and dark themes, system tray, and launch at login.
- Windows installer with a choice of install folder.

[Unreleased]: https://github.com/Hiroyki/Unify/compare/v0.1.6...HEAD
[0.1.6]: https://github.com/Hiroyki/Unify/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/Hiroyki/Unify/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/Hiroyki/Unify/releases/tag/v0.1.4
[0.1.3]: https://github.com/Hiroyki/Unify/releases/tag/v0.1.3
