# Contributing to Unify

Thanks for helping make Unify better. Bug reports, service requests, and pull requests are all welcome.

## Ways to help

- **Report a bug.** Open a [bug report](https://github.com/Hiroyki/Unify/issues/new?template=bug_report.yml) with steps to reproduce.
- **Request a service.** Open a [service request](https://github.com/Hiroyki/Unify/issues/new?template=service_request.yml) for a web app you want as a preset.
- **Suggest a feature.** Open a [feature request](https://github.com/Hiroyki/Unify/issues/new?template=feature_request.yml).
- **Help with macOS and Linux.** Builds for both are coming soon. Testing `npm run dist:mac` or `npm run dist:linux` on those systems and reporting what breaks helps them ship sooner.
- **Star the repo.** It helps other people find Unify.

## Development setup

You need Node.js 20 or later and npm.

```bash
git clone https://github.com/Hiroyki/Unify.git
cd Unify
npm install
npm start
```

Before you open a pull request, run:

```bash
npm run check
```

This checks the syntax of every app source file and confirms the required files exist.

## Where things live

| File | What to change there |
| --- | --- |
| `main.js` | Windows, menus, tray, sessions, app lifecycle |
| `renderer.js` | Sidebar, service presets, webviews, command palette |
| `index.html`, `*.css` | Layout and styling |
| `preload.js`, `webview-preload.js` | The restricted bridges between the app and web content |

## Pull requests

1. Fork the repo and create a branch from `main`, for example `fix/slack-badge` or `feat/signal-preset`.
2. Keep each pull request focused on one change.
3. Describe how you tested it, and attach screenshots for visible UI changes.
4. Make sure `npm run check` passes.

## Privacy

Never include passwords, session cookies, tokens, or private messages in issues, screenshots, logs, or commits.

## Code of conduct

By taking part, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
