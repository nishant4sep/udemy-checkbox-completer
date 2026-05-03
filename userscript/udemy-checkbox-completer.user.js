// ==UserScript==
// @name         Udemy Checkbox Completer
// @namespace    https://github.com/yourusername/udemy-checkbox-completer
// @version      1.3.0
// @description  Automatically marks all unchecked Udemy lectures as complete. No video watching required.
// @author       Your Name
// @license      MIT
// @match        https://www.udemy.com/course/*/learn/*
// @match        https://www.udemy.com/course/*/learn/
// @icon         https://www.google.com/s2/favicons?sz=64&domain=udemy.com
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// @run-at       document-idle
// ==/UserScript==

/* jshint esversion: 11 */
'use strict';

// ─── Configuration (persisted via GM_getValue/GM_setValue) ────────────────────

const CFG_KEY = 'ucc_config';

const DEFAULTS = {
  clickDelay:      180,   // ms between checkbox clicks
  scrollDelay:     80,    // ms after scroll-into-view
  expandDelay:     400,   // ms between section-expand attempts
  scrollStepDelay: 100,   // ms between lazy-load scroll steps
  scrollSteps:     130,   // number of scroll steps
  scrollStepSize:  1900,  // px per scroll step
  expandRetries:   10,    // how many times to try expanding sections
  rescanInterval:  50,    // re-scan DOM every N completions (0 = off)
  dryRun:          false, // simulate without clicking
  debugMode:       false, // verbose logging
};

function loadConfig() {
  try {
    return { ...DEFAULTS, ...JSON.parse(GM_getValue(CFG_KEY, '{}')) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveConfig(cfg) {
  GM_setValue(CFG_KEY, JSON.stringify(cfg));
}

// ─── Globals ──────────────────────────────────────────────────────────────────

let config = loadConfig();
let _paused  = false;
let _stopped = false;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const log = {
  info:  (...a) => console.log('[UCC]',  ...a),
  warn:  (...a) => console.warn('[UCC]', ...a),
  error: (...a) => console.error('[UCC]',...a),
  debug: (...a) => config.debugMode && console.debug('[UCC]', ...a),
};

// ─── Notification Toast ───────────────────────────────────────────────────────

(function injectToast() {
  const TOAST = '__ucc_toast__';
  const BAR   = '__ucc_bar__';
  if (document.getElementById(TOAST)) return;

  const toast = document.createElement('div');
  toast.id = TOAST;
  Object.assign(toast.style, {
    position: 'fixed', bottom: '24px', right: '24px',
    zIndex: '2147483647', padding: '12px 18px 20px',
    borderRadius: '10px', fontFamily: 'ui-monospace, monospace',
    fontSize: '13px', fontWeight: '500', maxWidth: '340px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    transition: 'opacity 0.4s ease, transform 0.4s ease',
    opacity: '0', transform: 'translateY(12px)',
    pointerEvents: 'none', userSelect: 'none',
  });

  const track = document.createElement('div');
  Object.assign(track.style, {
    position: 'absolute', bottom: '6px', left: '12px', right: '12px',
    height: '4px', borderRadius: '2px',
    background: 'rgba(255,255,255,0.15)', overflow: 'hidden',
  });

  const bar = document.createElement('div');
  bar.id = BAR;
  Object.assign(bar.style, {
    height: '100%', width: '0%', background: '#7c3aed',
    borderRadius: '2px', transition: 'width 0.3s ease',
  });

  track.appendChild(bar);
  toast.appendChild(track);
  document.body.appendChild(toast);
})();

const COLORS = {
  info:    ['#1c1c2e', '#7c3aed', '#e2d9f3'],
  success: ['#052e16', '#16a34a', '#bbf7d0'],
  warning: ['#2d1a00', '#d97706', '#fde68a'],
  error:   ['#2d0a0a', '#dc2626', '#fecaca'],
};
let _hideTimer;

function notify(msg, type = 'info', duration = 4000) {
  const t = document.getElementById('__ucc_toast__');
  if (!t) return;
  const [bg, border, color] = COLORS[type] || COLORS.info;
  Object.assign(t.style, {
    background: bg, border: `1px solid ${border}`, color,
    opacity: '1', transform: 'translateY(0)',
  });
  t.firstChild.textContent = '';   // clear old text nodes
  t.insertAdjacentText('afterbegin', msg);
  if (_hideTimer) clearTimeout(_hideTimer);
  if (duration > 0) {
    _hideTimer = setTimeout(() => {
      t.style.opacity   = '0';
      t.style.transform = 'translateY(12px)';
    }, duration);
  }
}

function updateBar(done, total) {
  const bar = document.getElementById('__ucc_bar__');
  if (bar) bar.style.width = total > 0 ? `${Math.round((done/total)*100)}%` : '0%';
}

// ─── Core Logic ───────────────────────────────────────────────────────────────

async function expandSections() {
  log.info('Expanding all sections…');
  notify('📂 Expanding sections…', 'info');
  for (let i = 0; i < config.expandRetries; i++) {
    if (_stopped) return;
    const btns = [...document.querySelectorAll('button[aria-expanded="false"]')];
    if (!btns.length) break;
    btns.forEach((b) => b.click());
    log.debug(`Expand attempt ${i+1}: clicked ${btns.length} buttons`);
    await sleep(config.expandDelay);
  }
}

async function forceLoadSections() {
  log.info('Force-loading lazy sections…');
  notify('⏬ Loading all sections…', 'info');
  const sidebar = document.querySelector('aside') || document.scrollingElement;
  for (let i = 0; i < config.scrollSteps; i++) {
    if (_stopped) return;
    sidebar.scrollTop += config.scrollStepSize;
    await sleep(config.scrollStepDelay);
  }
  sidebar.scrollTop = 0;
  await sleep(1500);
}

function isIncomplete(box) {
  const label = (box.getAttribute('aria-label') || '').toLowerCase();
  return label.includes('as complete') && !label.includes('as incomplete');
}

async function processCheckboxes() {
  const all = [...document.querySelectorAll('input[data-purpose="progress-toggle-button"]')];
  const total = all.length;

  if (total === 0) {
    log.warn('No checkboxes found. Try running again after the page fully loads.');
    notify('⚠ No checkboxes found', 'warning');
    return { completed: 0, errors: 0 };
  }

  const unchecked = all.filter(isIncomplete);
  log.info(`Total: ${total} | Already done: ${total - unchecked.length} | To do: ${unchecked.length}`);
  notify(`📋 ${unchecked.length} lectures to complete`, 'info');

  if (unchecked.length === 0) {
    notify('✅ All lectures already complete!', 'success', 0);
    return { completed: 0, errors: 0 };
  }

  let completed = 0;
  let errors    = 0;

  for (let i = 0; i < unchecked.length; i++) {
    if (_stopped) break;
    while (_paused && !_stopped) await sleep(200);

    const box      = unchecked[i];
    const progress = `[${i+1}/${unchecked.length}]`;

    try {
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await sleep(clamp(config.scrollDelay, 40, 300));

      if (config.dryRun) {
        log.debug(`${progress} [DRY RUN] Would click: "${box.getAttribute('aria-label')}"`);
      } else {
        box.click();
        completed++;
        updateBar(completed, unchecked.length);
        const pct = Math.round((completed / unchecked.length) * 100);
        log.info(`${progress} ✓ ${pct}%`);
      }
    } catch (err) {
      errors++;
      log.error(`${progress} Error:`, err);
    }

    // Re-scan for dynamically loaded lectures
    if (config.rescanInterval > 0 && (i+1) % config.rescanInterval === 0) {
      const fresh = [...document.querySelectorAll('input[data-purpose="progress-toggle-button"]')]
        .filter((b) => !unchecked.includes(b) && isIncomplete(b));
      if (fresh.length) {
        log.info(`Re-scan found ${fresh.length} new lectures.`);
        unchecked.push(...fresh);
      }
    }

    await sleep(i % 20 === 19 ? config.clickDelay * 3 : config.clickDelay);
  }

  return { completed, errors };
}

// ─── Main Runner ──────────────────────────────────────────────────────────────

async function run() {
  _paused  = false;
  _stopped = false;
  config   = loadConfig();

  console.clear();
  log.info('=== Udemy Checkbox Completer v1.3.0 ===');
  notify('🚀 Starting…', 'info');

  if (config.dryRun) log.warn('[DRY RUN] Nothing will be clicked.');

  const t0 = Date.now();
  await expandSections();
  await forceLoadSections();
  const { completed, errors } = await processCheckboxes();
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

  log.info(`Done in ${elapsed}s — Completed: ${completed} | Errors: ${errors}`);
  notify(
    errors === 0
      ? `✅ Done! ${completed} lectures completed in ${elapsed}s`
      : `⚠ Done with ${errors} errors. ${completed} completed.`,
    errors === 0 ? 'success' : 'warning',
    0,
  );
}

// ─── Menu Commands ────────────────────────────────────────────────────────────

GM_registerMenuCommand('▶  Run Completer',         () => run());
GM_registerMenuCommand('⏸  Pause',                 () => { _paused = true;  notify('⏸ Paused',  'warning', 0); });
GM_registerMenuCommand('▶  Resume',                () => { _paused = false; notify('▶ Resumed', 'success'); });
GM_registerMenuCommand('⏹  Stop',                  () => { _stopped = true; notify('⏹ Stopped', 'error'); });
GM_registerMenuCommand('🔧 Toggle Dry-Run Mode',   () => {
  config.dryRun = !config.dryRun;
  saveConfig(config);
  notify(`Dry-run: ${config.dryRun ? 'ON' : 'OFF'}`, 'info');
});
GM_registerMenuCommand('🐛 Toggle Debug Mode',     () => {
  config.debugMode = !config.debugMode;
  saveConfig(config);
  notify(`Debug: ${config.debugMode ? 'ON' : 'OFF'}`, 'info');
});

// ─── Expose on window for DevTools control ────────────────────────────────────

window.UCC = {
  run,
  pause:  () => { _paused = true; },
  resume: () => { _paused = false; },
  stop:   () => { _stopped = true; },
  config,
};

log.info('Udemy Checkbox Completer loaded. Use the Tampermonkey menu or window.UCC.run() to start.');
