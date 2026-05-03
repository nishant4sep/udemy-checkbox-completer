<div align="center">

# ☑ Udemy Checkbox Completer

**Automatically mark all Udemy lectures as complete — no video watching required.**

[![License: MIT](https://img.shields.io/badge/License-MIT-a78bfa.svg?style=flat-square)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.3.0-7c3aed?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-4285F4?style=flat-square&logo=googlechrome)](extension/)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-Userscript-CC2E2E?style=flat-square)](userscript/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-86efac?style=flat-square)](CONTRIBUTING.md)

Three delivery formats. One confirmed working selector. Zero video watching.

[Chrome Extension](#-chrome-extension) · [Tampermonkey Userscript](#-tampermonkey-userscript) · [Bookmarklet](#-bookmarklet) · [FAQ](#-faq) · [Troubleshooting](#-troubleshooting)

</div>

---

## ⚠ Disclaimer

> **This tool is for personal productivity use on courses you are legitimately enrolled in.**
>
> Using automation scripts may violate [Udemy's Terms of Service](https://www.udemy.com/terms/).
> The authors of this project accept no liability for account suspensions, bans, or any consequences
> resulting from its use. You use this tool entirely at your own risk.
>
> This tool does **not** bypass payment, access courses without enrollment, generate certificates
> fraudulently, or interact with Udemy's servers directly. It only clicks DOM elements that are
> already visible and accessible to the logged-in user.

---

## 🚀 What it does

Udemy's curriculum sidebar has checkboxes that mark lectures as complete. This tool:

1. **Expands all collapsed sections** automatically
2. **Scrolls the sidebar** to force-load lazy-rendered sections
3. **Detects only incomplete lectures** via the confirmed working selector
4. **Clicks each unchecked checkbox** with configurable delays
5. **Re-scans dynamically** for new content loaded by React

It works on courses with 500+ lectures. It does not watch videos.

---

## 📸 Screenshots

> *Screenshots below show the extension popup and in-page notification toast.*

| Extension Popup | In-Page Toast |
|---|---|
| ![Extension popup showing progress bar and controls](docs/screenshots/popup-running.png) | ![Page toast showing completion status](docs/screenshots/toast-complete.png) |

| Options Page | DevTools Console |
|---|---|
| ![Options page with configurable timing settings](docs/screenshots/options-page.png) | ![Console output showing lecture completion log](docs/screenshots/console-log.png) |

---

## 📦 Delivery Formats

| Format | Best for | Persistence | UI |
|---|---|---|---|
| Chrome Extension | Daily use, large courses | ✅ chrome.storage | Popup + toast |
| Tampermonkey | Power users | ✅ GM_getValue | Menu + toast |
| Bookmarklet | One-off, no install | ❌ | Toast |
| DevTools (raw) | Debugging | ❌ | Console only |

---

## 🧩 Chrome Extension

### Install (developer mode)

1. Clone or [download ZIP](https://github.com/yourusername/udemy-checkbox-completer/archive/refs/heads/main.zip)
2. Open Chrome → `chrome://extensions/`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `extension/` folder from this project

### Usage

1. Navigate to any Udemy course: `udemy.com/course/*/learn/*`
2. Click the ☑ extension icon
3. Hit **▶ Run Completer**
4. Watch the progress bar fill up

### Controls

| Button | Action |
|---|---|
| ▶ Run | Start automation |
| ⏸ Pause | Pause between current and next click |
| ▶ Resume | Resume after pause |
| ⏹ Stop | Abort the current run |

### Settings

Click **Settings** in the popup footer to configure all timing and behavior parameters.

---

## 🐒 Tampermonkey Userscript

### Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser
2. Click: **[Install Userscript](userscript/udemy-checkbox-completer.user.js)** *(or open the file and copy-paste into a new script)*
3. Navigate to a Udemy course page
4. Open the Tampermonkey menu → **▶ Run Completer**

### Menu Commands

| Command | Action |
|---|---|
| ▶ Run Completer | Start automation |
| ⏸ Pause | Pause |
| ▶ Resume | Resume |
| ⏹ Stop | Stop |
| 🔧 Toggle Dry-Run | Simulate without clicking |
| 🐛 Toggle Debug | Verbose console logging |

### DevTools control

```javascript
// Available on window.UCC after script loads
window.UCC.run();
window.UCC.pause();
window.UCC.resume();
window.UCC.stop();
```

---

## 🔖 Bookmarklet

### Install

1. Build the minified version:
   ```bash
   npm install && npm run build:bookmarklet
   ```
2. Copy the contents of `bookmarklet/bookmarklet.min.js`
3. Create a new browser bookmark
4. Paste the `javascript:...` string as the URL
5. Navigate to a Udemy course page and click the bookmark

Or use `bookmarklet/bookmarklet.js` as a readable DevTools paste.

---

## 🔬 DevTools (Raw Scripts)

For quick testing without any installation. Open Chrome DevTools (`F12`),
paste into the **Console** tab on a Udemy course learn page.

### Diagnostic — check selectors first

```javascript
// Paste scripts/test-selectors.js to verify detection
```

### Full run

```javascript
// Paste bookmarklet/bookmarklet.js  (readable version)
```

---

## ⚙ Configuration Reference

All values are configurable in the extension options page, via `window.UCC.config`,
or by editing the `CFG` object at the top of any entry point.

| Parameter | Default | Description |
|---|---|---|
| `clickDelay` | `180` ms | Delay between checkbox clicks |
| `scrollDelay` | `80` ms | Delay after scroll-into-view |
| `expandDelay` | `400` ms | Delay between section-expand attempts |
| `scrollStepDelay` | `100` ms | Delay between lazy-load scroll steps |
| `scrollSteps` | `130` | Number of scroll increments |
| `scrollStepSize` | `1900` px | Pixels per scroll step |
| `expandRetries` | `10` | Times to retry expanding collapsed sections |
| `rescanInterval` | `50` | Re-scan DOM every N completions (`0` = off) |
| `dryRun` | `false` | Simulate without clicking |
| `debugMode` | `false` | Verbose console output |

---

## 🏗 Architecture

```
udemy-checkbox-completer/
│
├── src/                        # Shared ES module source
│   ├── core/
│   │   └── engine.js           # Main automation engine class
│   └── utils/
│       ├── config.js           # Default config + buildConfig()
│       ├── helpers.js          # sleep, clamp, scroll, format helpers
│       ├── logger.js           # Structured console logger
│       └── notifications.js   # In-page floating toast UI
│
├── extension/                  # Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── background.js           # Service worker
│   ├── content/
│   │   └── content.js          # Injected into Udemy pages
│   ├── popup/
│   │   ├── popup.html          # Extension popup
│   │   └── popup.js
│   ├── options/
│   │   ├── options.html        # Settings page
│   │   └── options.js
│   └── icons/                  # 16/32/48/128px icons
│
├── userscript/
│   └── udemy-checkbox-completer.user.js   # Self-contained Tampermonkey script
│
├── bookmarklet/
│   ├── bookmarklet.js          # Readable source
│   └── bookmarklet.min.js      # Generated one-liner (gitignored)
│
├── scripts/
│   ├── build-bookmarklet.js    # Minify bookmarklet
│   ├── build-extension.js      # Package extension ZIP
│   └── test-selectors.js       # DevTools diagnostic utility
│
└── docs/
    └── screenshots/            # UI screenshots
```

### Core pipeline

```
run()
 ├─ _expandAllSections()     → click all collapsed buttons (retried N times)
 ├─ _forceLoadAllSections()  → scroll sidebar to trigger lazy rendering
 └─ _processCheckboxes()
      ├─ querySelectorAll('input[data-purpose="progress-toggle-button"]')
      ├─ filter: isIncomplete() → aria-label includes "as complete"
      └─ for each unchecked:
           scrollIntoView() → sleep(scrollDelay) → box.click()
           every rescanInterval items: re-scan DOM for new checkboxes
```

---

## ❓ FAQ

**Q: Does this watch the videos?**
No. It only clicks the checkboxes. Lecture progress on Udemy is tracked server-side;
this tool does not simulate video watch events.

**Q: Will I get a certificate?**
Certificates depend on Udemy's own completion logic. Marking lectures complete
via checkboxes may or may not trigger certificate issuance depending on the course.

**Q: Will my account get banned?**
There is no public reporting of accounts being banned for checkbox clicking.
However, it may violate ToS. Use at your own discretion, and consider using
longer delays (`clickDelay: 500+`) to appear more human-like.

**Q: It found 0 checkboxes. What do I do?**
- Make sure you're on a `udemy.com/course/*/learn/*` URL, not the course landing page
- Wait for the page to fully load before running
- Run the `test-selectors.js` diagnostic to check what the DOM actually contains
- Udemy may have updated their UI — check the [Issues](https://github.com/yourusername/udemy-checkbox-completer/issues) page

**Q: Can I run this on multiple tabs?**
Yes, but do so sequentially, not simultaneously. Parallel runs on the same account
may look suspicious.

**Q: How long does it take for a 200-lecture course?**
With default delays (~180 ms/click), roughly:
`200 lectures × 0.26s avg = ~52 seconds` plus ~30s for the scroll/expand phase.
Total: roughly **90 seconds** for a 200-lecture course.

**Q: Can I use this on mobile?**
Not directly. The extension and userscript require a desktop browser. The bookmarklet
could theoretically work in some mobile browsers' bookmarklet runners, but this is untested.

---

## 🐛 Troubleshooting

### "No checkboxes found"
- You may be on the course landing page, not the player. The URL must contain `/learn/`
- The sidebar may not have finished rendering. Wait 5 seconds and try again
- Run `test-selectors.js` in DevTools to check what's in the DOM
- Udemy may have changed their HTML — open an issue with a screenshot of the checkbox element

### Extension not activating on Udemy pages
- Reload the extension after installing (`chrome://extensions/` → reload icon)
- Hard-reload the Udemy page (`Ctrl+Shift+R`)
- Check that the URL matches `udemy.com/course/*/learn/*` exactly

### Script runs but nothing gets checked
- Make sure `dryRun` is set to `false`
- Check the console for errors (enable `debugMode`)
- Some lectures may already be complete — check the console count summary

### Script freezes mid-way
- Large courses (500+) can take 3–5 minutes. Be patient
- If the tab becomes unresponsive, increase `scrollStepDelay` and decrease `scrollStepSize`
- Try running in a separate window with DevTools closed (DevTools can slow page scripting)

### "Content script not found" in extension
- Reload the Udemy tab after installing the extension
- Ensure you're using Chrome 100+ or Chromium-based browser

---

## 🗺 Roadmap

- [ ] Firefox extension (WebExtensions API)
- [ ] Safari userscript support
- [ ] Per-section selective completion
- [ ] Whitelist/blacklist specific lecture titles
- [ ] Export completion report to CSV
- [ ] Auto-retry on network errors
- [ ] Optional completion sound/notification

---

## ⚠ Known Limitations

- **React DOM only**: Relies on Udemy's current React-rendered UI. Major UI redesigns may break selectors
- **No quiz completion**: Only lecture checkboxes. Assignments and coding exercises are not affected
- **No certificate guarantee**: Completion percentage and certificate issuance are server-side decisions
- **English UI assumed**: The `aria-label` detection looks for English text ("as complete"). Other locales may need selector adjustment
- **Single-page**: Must be re-run if you navigate away and return

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

Bug reports, feature requests, and PRs are all welcome.

---

## 📜 Changelog

See [CHANGELOG.md](CHANGELOG.md) for full version history.

---

<div align="center">

Made with ☑ and way too much free time.

**[MIT License](LICENSE)** · [Report a Bug](https://github.com/yourusername/udemy-checkbox-completer/issues/new?template=bug_report.md) · [Request a Feature](https://github.com/yourusername/udemy-checkbox-completer/issues/new?template=feature_request.md)

</div>
