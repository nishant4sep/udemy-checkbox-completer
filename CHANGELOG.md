# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.3.0] — 2025-07-01

### Added
- Chrome Extension (Manifest V3) with popup UI and options page
- Pause / Resume / Stop controls in all three delivery formats
- Dry-run mode: simulate the full flow without clicking anything
- Debug mode: verbose console output for troubleshooting
- DOM re-scan every N completions for dynamically loaded lectures
- ETA estimation displayed in extension popup
- Floating notification toast UI injected into the page
- Progress bar inside toast showing real-time completion percentage
- Adaptive delay: every 20 clicks adds a longer pause to reduce rate-limit risk
- `test-selectors.js` diagnostic utility
- Build scripts for generating minified bookmarklet

### Changed
- Merged best logic from both original working scripts
- Refactored everything into modular ES module architecture
- `isIncomplete()` now uses a tighter aria-label check to prevent false positives
- Scroll phase uses configurable `scrollSteps` × `scrollStepSize` instead of hardcoded values

### Fixed
- Edge case where already-complete lectures were double-clicked due to loose aria-label matching

---

## [1.2.0] — 2025-05-15

### Added
- Tampermonkey userscript with GM menu commands (Run / Pause / Resume / Stop)
- Settings persistence via `GM_getValue` / `GM_setValue`

### Changed
- Refactored bookmarklet to use a config object at the top

---

## [1.1.0] — 2025-03-10

### Added
- Bookmarklet version

### Fixed
- Sidebar scroll fallback when `<aside>` is not found

---

## [1.0.0] — 2025-01-20

### Added
- Initial release: working DevTools console scripts
- Confirmed working selector: `input[data-purpose="progress-toggle-button"]`
- Basic section expansion and lazy-load scrolling
