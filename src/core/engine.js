/**
 * @file engine.js
 * @description Core automation engine for Udemy checkbox completion.
 *              Handles section expansion, lazy-load scrolling, checkbox
 *              detection, and sequential clicking with configurable timing.
 */

'use strict';

import { Logger } from '../utils/logger.js';
import { sleep, scrollElement, clamp } from '../utils/helpers.js';
import { DEFAULT_CONFIG } from '../utils/config.js';
import { NotificationUI } from '../utils/notifications.js';

// ─── Selectors ────────────────────────────────────────────────────────────────

const SELECTORS = {
  /** The ONLY confirmed working selector for lecture completion checkboxes */
  CHECKBOX: 'input[data-purpose="progress-toggle-button"]',
  /** Collapsed section toggle buttons */
  COLLAPSED_SECTION: 'button[aria-expanded="false"]',
  /** Sidebar / curriculum panel */
  SIDEBAR: 'aside',
};

// ─── Engine Class ─────────────────────────────────────────────────────────────

export class UdemyEngine {
  /**
   * @param {Partial<typeof DEFAULT_CONFIG>} userConfig
   */
  constructor(userConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...userConfig };
    this.log = new Logger(this.config.debugMode);
    this.ui = new NotificationUI();

    this._paused = false;
    this._stopped = false;
    this._stats = {
      totalFound: 0,
      completed: 0,
      skipped: 0,
      errors: 0,
      startTime: null,
    };
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /** Pause execution between clicks */
  pause() {
    this._paused = true;
    this.log.info('Paused. Call .resume() to continue.');
    this.ui.show('⏸ Paused', 'warning');
  }

  /** Resume after pause */
  resume() {
    this._paused = false;
    this.log.info('Resumed.');
    this.ui.show('▶ Resumed', 'success');
  }

  /** Abort the current run entirely */
  stop() {
    this._stopped = true;
    this._paused = false;
    this.log.info('Stopped by user.');
    this.ui.show('⏹ Stopped', 'error');
  }

  /** Return a snapshot of current progress */
  getStats() {
    return { ...this._stats };
  }

  /**
   * Main entry point. Runs the full automation pipeline.
   * @returns {Promise<object>} Final stats object
   */
  async run() {
    this._reset();
    this._stats.startTime = Date.now();

    this.log.info('=== Udemy Checkbox Completer ===');
    this.ui.show('🚀 Starting…', 'info');

    try {
      if (this.config.dryRun) {
        this.log.warn('[DRY RUN] No checkboxes will actually be clicked.');
      }

      await this._expandAllSections();
      await this._forceLoadAllSections();
      await this._processCheckboxes();
    } catch (err) {
      this.log.error('Fatal error in run():', err);
      this.ui.show('❌ Fatal error — see console', 'error');
    }

    this._printSummary();
    return this.getStats();
  }

  // ─── Pipeline Steps ─────────────────────────────────────────────────────────

  /**
   * Click every collapsed section button to expand the curriculum.
   * Retries up to config.expandRetries times to catch newly revealed sections.
   */
  async _expandAllSections() {
    this.log.info('Step 1/3 — Expanding all sections…');
    this.ui.show('📂 Expanding sections…', 'info');

    let expanded = 0;

    for (let attempt = 0; attempt < this.config.expandRetries; attempt++) {
      if (this._stopped) return;

      const collapsed = [
        ...document.querySelectorAll(SELECTORS.COLLAPSED_SECTION),
      ];

      if (collapsed.length === 0) break;

      collapsed.forEach((btn) => btn.click());
      expanded += collapsed.length;

      this.log.debug(
        `Attempt ${attempt + 1}: clicked ${collapsed.length} collapsed buttons`,
      );

      await sleep(this.config.expandDelay);
    }

    this.log.info(`Sections expanded (${expanded} total clicks).`);
  }

  /**
   * Scroll the sidebar to trigger lazy-loading of all curriculum sections,
   * then reset scroll to top.
   */
  async _forceLoadAllSections() {
    this.log.info('Step 2/3 — Force-loading lazy sections…');
    this.ui.show('⏬ Loading all sections…', 'info');

    const sidebar =
      document.querySelector(SELECTORS.SIDEBAR) ||
      document.scrollingElement;

    const { scrollSteps, scrollStepSize, scrollStepDelay } = this.config;

    for (let i = 0; i < scrollSteps; i++) {
      if (this._stopped) return;
      sidebar.scrollTop += scrollStepSize;
      await sleep(scrollStepDelay);
    }

    sidebar.scrollTop = 0;
    await sleep(1500);

    this.log.info('Lazy-load scroll complete.');
  }

  /**
   * Detect all lecture checkboxes, filter to unchecked only,
   * and click them one by one with configurable delays.
   */
  async _processCheckboxes() {
    this.log.info('Step 3/3 — Processing checkboxes…');

    const all = [
      ...document.querySelectorAll(this.config.checkboxSelector),
    ];

    this._stats.totalFound = all.length;

    if (all.length === 0) {
      this.log.warn(
        'No checkboxes found! The page might not be fully loaded, ' +
          'or the selector may have changed. Try running again.',
      );
      this.ui.show('⚠ No checkboxes found', 'warning');
      return;
    }

    this.log.info(`Found ${all.length} total checkboxes.`);
    this.ui.show(`📋 Found ${all.length} lectures`, 'info');

    // Filter to incomplete only
    const unchecked = all.filter((box) => this._isIncomplete(box));
    const alreadyDone = all.length - unchecked.length;

    this.log.info(
      `Already complete: ${alreadyDone} | To complete: ${unchecked.length}`,
    );

    if (unchecked.length === 0) {
      this.log.info('All lectures are already marked complete. Nothing to do!');
      this.ui.show('✅ All done already!', 'success');
      return;
    }

    for (let i = 0; i < unchecked.length; i++) {
      if (this._stopped) break;
      await this._waitIfPaused();

      const box = unchecked[i];
      const progress = `[${i + 1}/${unchecked.length}]`;

      try {
        await this._clickCheckbox(box, progress);
        this._stats.completed++;
      } catch (err) {
        this._stats.errors++;
        this.log.error(`${progress} Error clicking checkbox:`, err);
      }

      // Re-scan periodically for dynamically added lectures
      if (
        this.config.rescanInterval > 0 &&
        (i + 1) % this.config.rescanInterval === 0
      ) {
        await this._rescanForNew(unchecked);
      }

      // Adaptive delay — slightly longer every N items to avoid rate limits
      const delay =
        i % 20 === 19
          ? this.config.clickDelay * 3
          : this.config.clickDelay;

      await sleep(delay);
    }
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  /**
   * Determine whether a checkbox represents an incomplete lecture.
   * Udemy sets aria-label to "Mark as complete" when unchecked,
   * and "Mark as incomplete" when checked.
   *
   * @param {HTMLInputElement} box
   * @returns {boolean}
   */
  _isIncomplete(box) {
    const label = (box.getAttribute('aria-label') || '').toLowerCase();
    // "Mark as complete"  → needs to be clicked  → incomplete
    // "Mark as incomplete" → already done         → skip
    return label.includes('as complete') && !label.includes('as incomplete');
  }

  /**
   * Scroll a checkbox into view and click it (unless dry-run mode is on).
   *
   * @param {HTMLInputElement} box
   * @param {string} progress - Label like "[3/120]"
   */
  async _clickCheckbox(box, progress) {
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    await sleep(clamp(this.config.scrollDelay, 40, 300));

    if (this.config.dryRun) {
      this.log.debug(`${progress} [DRY RUN] Would click: "${box.getAttribute('aria-label')}"`);
      return;
    }

    box.click();

    const pct = Math.round(
      ((this._stats.completed + 1) / this._stats.totalFound) * 100,
    );
    this.log.info(`${progress} ✓ Completed (${pct}% overall)`);
    this.ui.updateProgress(this._stats.completed + 1, this._stats.totalFound);
  }

  /**
   * Re-scan the DOM for any newly revealed checkboxes not in the original set.
   * Useful when the Udemy React app renders new sections after clicking.
   *
   * @param {HTMLInputElement[]} alreadyProcessed
   */
  async _rescanForNew(alreadyProcessed) {
    this.log.debug('Re-scanning for dynamically loaded lectures…');
    const fresh = [
      ...document.querySelectorAll(this.config.checkboxSelector),
    ].filter(
      (box) => !alreadyProcessed.includes(box) && this._isIncomplete(box),
    );

    if (fresh.length > 0) {
      this.log.info(`Re-scan found ${fresh.length} new unchecked lectures.`);
      // Push them into the current iteration by mutating the array
      alreadyProcessed.push(...fresh);
    }
  }

  /** Block execution while paused, polling every 200 ms */
  async _waitIfPaused() {
    while (this._paused && !this._stopped) {
      await sleep(200);
    }
  }

  /** Reset internal state for a fresh run */
  _reset() {
    this._paused = false;
    this._stopped = false;
    this._stats = {
      totalFound: 0,
      completed: 0,
      skipped: 0,
      errors: 0,
      startTime: null,
    };
  }

  /** Log a human-readable summary after the run finishes */
  _printSummary() {
    const elapsed = ((Date.now() - this._stats.startTime) / 1000).toFixed(1);
    const { completed, totalFound, errors } = this._stats;

    this.log.info('');
    this.log.info('════════════════════════════════');
    this.log.info('         RUN COMPLETE           ');
    this.log.info('════════════════════════════════');
    this.log.info(`  Lectures found  : ${totalFound}`);
    this.log.info(`  Completed       : ${completed}`);
    this.log.info(`  Errors          : ${errors}`);
    this.log.info(`  Time elapsed    : ${elapsed}s`);
    this.log.info('════════════════════════════════');

    if (errors === 0) {
      this.ui.show(`✅ Done! Completed ${completed} lectures.`, 'success');
    } else {
      this.ui.show(
        `⚠ Done with ${errors} errors. Check console.`,
        'warning',
      );
    }
  }
}
