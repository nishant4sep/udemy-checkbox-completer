# Contributing

Thank you for your interest in contributing to **Udemy Checkbox Completer**!

This is a small, focused automation toolkit. Contributions should keep it lean,
readable, and well-commented.

---

## Ways to contribute

- 🐛 **Bug reports** — Open an issue with steps to reproduce, browser version, and console output
- 💡 **Feature suggestions** — Open an issue tagged `enhancement` before starting work
- 🔧 **Code contributions** — Fork → branch → PR (see workflow below)
- 📖 **Documentation** — Improve the README, add examples, fix typos
- 🧪 **Testing** — Try it on large/unusual Udemy courses and report results

---

## Development setup

```bash
git clone https://github.com/yourusername/udemy-checkbox-completer.git
cd udemy-checkbox-completer
npm install
```

### Useful commands

| Command                     | Description                                  |
|-----------------------------|----------------------------------------------|
| `npm run build:bookmarklet` | Generate minified bookmarklet one-liner      |
| `npm run build:extension`   | Package extension ZIP for distribution       |
| `npm run lint`              | Lint all JS files                            |
| `npm test`                  | Run the selector diagnostic script           |

---

## PR workflow

1. Fork the repository
2. Create a branch: `git checkout -b feat/your-feature-name`
3. Write clean, commented code
4. Test manually on a real Udemy course page
5. Update `CHANGELOG.md` under `[Unreleased]`
6. Open a PR with a clear description of what changed and why

---

## Code style

- **ES2020+** modern JavaScript
- `'use strict'` at the top of every file
- JSDoc comments on all exported functions
- No external runtime dependencies (this runs inside arbitrary web pages)
- Keep timing values configurable — never hardcode magic numbers

---

## Selector stability

The core selector `input[data-purpose="progress-toggle-button"]` was confirmed
working as of mid-2025. If Udemy updates their React UI and breaks the selector:

1. Open DevTools on a Udemy course page
2. Inspect a lecture checkbox
3. Look for the `data-purpose` attribute or a new stable identifier
4. Update `src/utils/config.js` and all entry points
5. Add a note to the CHANGELOG

---

## Scope

This project specifically targets:
- Enrolled Udemy courses (courses you already have access to)
- Checkbox toggling only (not video playback, quizzes, or certificates)

PRs that add features outside this scope will be reviewed carefully.

---

## Code of Conduct

Be respectful. Constructive criticism is welcome; personal attacks are not.
