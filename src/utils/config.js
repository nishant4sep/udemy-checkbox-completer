/**
 * @file config.js
 * @description Default configuration values for the Udemy Checkbox Completer.
 *              Every value is overridable by the user via the extension popup,
 *              the userscript GM_getValue store, or the bookmarklet prompt.
 */

'use strict';

export const DEFAULT_CONFIG = {
  // ── Selectors ──────────────────────────────────────────────────────────────

  /** Confirmed working selector for Udemy lecture completion checkboxes */
  checkboxSelector: 'input[data-purpose="progress-toggle-button"]',

  // ── Timing (milliseconds) ──────────────────────────────────────────────────

  /** Delay between each checkbox click */
  clickDelay: 180,

  /** Delay added after scroll-into-view, before clicking */
  scrollDelay: 80,

  /** Delay between each section-expansion attempt */
  expandDelay: 400,

  /** Step delay during lazy-load scroll */
  scrollStepDelay: 100,

  // ── Scrolling ──────────────────────────────────────────────────────────────

  /** Number of scroll increments to force-load all lazy sections */
  scrollSteps: 130,

  /** Pixels to scroll per step during lazy-load phase */
  scrollStepSize: 1900,

  // ── Expansion ─────────────────────────────────────────────────────────────

  /** How many times to retry clicking collapsed section buttons */
  expandRetries: 10,

  // ── Dynamic content ───────────────────────────────────────────────────────

  /**
   * After every N completions, re-scan the DOM for newly rendered checkboxes.
   * Set to 0 to disable re-scanning.
   */
  rescanInterval: 50,

  // ── Safety / Modes ────────────────────────────────────────────────────────

  /**
   * Dry-run mode: simulate the full flow without clicking anything.
   * Useful for verifying detection logic before a real run.
   */
  dryRun: false,

  /**
   * Safe mode: adds extra delays and performs a DOM verification check
   * before each click to ensure the element is still attached.
   */
  safeMode: false,

  /** Enable verbose console output */
  debugMode: false,
};

/**
 * Merge user-supplied settings with defaults.
 * Unknown keys are silently ignored to prevent prototype pollution.
 *
 * @param {object} userSettings
 * @returns {typeof DEFAULT_CONFIG}
 */
export function buildConfig(userSettings = {}) {
  const merged = { ...DEFAULT_CONFIG };

  for (const key of Object.keys(DEFAULT_CONFIG)) {
    if (Object.prototype.hasOwnProperty.call(userSettings, key)) {
      // Type-guard: only accept same type as default
      if (typeof userSettings[key] === typeof DEFAULT_CONFIG[key]) {
        merged[key] = userSettings[key];
      }
    }
  }

  return merged;
}
