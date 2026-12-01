# Changelog

All notable changes to Unify are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Coming soon
- macOS build (Intel and Apple silicon).
- Linux builds (AppImage and .deb).

## [0.1.1] - 2026-12-01

### Fixed
- Disabled embedded WebAuthn requests so Google and other services fall back to password sign-in instead of opening an unexpected Windows Security hardware-key prompt.

### Added
- MIT license, contribution guide, issue templates, and CI checks.
- `npm run check`, `npm run dist:mac`, and `npm run dist:linux` scripts.

## [0.1.0] - 2026-12-01

First public release, for Windows 10 and 11 (x64).

### Added
- One sidebar for 28 preset services across chat, social, email, work, AI, and music, plus custom URLs.
- Separate persistent sessions per service, so you can add the same site more than once.
- Command palette (`Ctrl+K`) and keyboard switching (`Ctrl+1` to `Ctrl+9`, `Ctrl+Tab`).
- Unread badges, Do Not Disturb, and automatic hibernation of idle services.
- Light and dark themes, system tray, and launch at login.
- Windows installer with a choice of install folder.

[Unreleased]: https://github.com/Hiroyki/Unify/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/Hiroyki/Unify/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Hiroyki/Unify/releases/tag/v0.1.0
