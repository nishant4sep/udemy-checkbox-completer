/**
 * @file content.js
 * @description Content script injected into Udemy course pages.
 *              Receives commands from the popup and executes the automation.
 *              Sends progress updates back to the popup.
 */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────────

let _paused  = false;
let _stopped = false;
let _running = false;

// ─── Config defaults (overridden at runtime by popup) ─────────────────────────

let config = {
  clickDelay:      180,
  scrollDelay:     80,
  expandDelay:     400,
  scrollStepDelay: 100,
  scrollSteps:     130,
  scrollStepSize:  1900,
  expandRetries:   10,
  rescanInterval:  50,
  dryRun:          false,
  debugMode:       false,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function send(type, payload = {}) {
  try { chrome.runtime.sendMessage({ type, ...payload }); } catch (_) {}
}

const log = {
  info:  t => { console.log('[UCC]', t); send('LOG', { text: t, level: 'info' }); },
  warn:  t => { console.warn('[UCC]', t); send('LOG', { text: t, level: 'warn' }); },
  error: t => { console.error('[UCC]', t); send('LOG', { text: t, level: 'err' }); },
  debug: t => { if (config.debugMode) console.debug('[UCC]', t); },
};

// ─── Core pipeline ────────────────────────────────────────────────────────────

async function expandSections() {
  log.info('Expanding all sections…');
  for (let i = 0; i < config.expandRetries; i++) {
    if (_stopped) return;
    const btns = [...document.querySelectorAll('button[aria-expanded="false"]')];
    if (!btns.length) break;
    btns.forEach(b => b.click());
    log.debug(`Expand attempt ${i+1}: ${btns.length} buttons`);
    await sleep(config.expandDelay);
  }
}

async function forceLoadSections() {
  log.info('Loading lazy sections…');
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
  const lbl = (box.getAttribute('aria-label') || '').toLowerCase();
  return lbl.includes('as complete') && !lbl.includes('as incomplete');
}

function estimateETA(done, total, elapsedMs) {
  if (done === 0) return '';
  const ms = (elapsedMs / done) * (total - done);
  const s  = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s/60)}m ${s%60}s`;
}

async function processCheckboxes() {
  const all  = [...document.querySelectorAll('input[data-purpose="progress-toggle-button"]')];
  const total = all.length;

  if (!total) {
    log.warn('No checkboxes found.');
    send('ERROR', { text: 'No checkboxes found. Is the course page fully loaded?' });
    return;
  }

  const unchecked = all.filter(isIncomplete);
  log.info(`Found ${total} total | ${unchecked.length} to complete`);

  if (!unchecked.length) {
    log.info('All lectures already complete!');
    send('DONE', { completed: 0, total });
    return;
  }

  let done = 0;
  const t0 = Date.now();

  for (let i = 0; i < unchecked.length; i++) {
    if (_stopped) break;
    while (_paused && !_stopped) await sleep(200);

    const box = unchecked[i];
    try {
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await sleep(clamp(config.scrollDelay, 40, 300));

      if (!config.dryRun) {
        box.click();
        done++;
      } else {
        log.debug(`[DRY RUN] Would click: "${box.getAttribute('aria-label')}"`);
      }

      const eta = estimateETA(done || i+1, unchecked.length, Date.now() - t0);
      send('PROGRESS', { done, total: unchecked.length, eta });
      log.debug(`[${i+1}/${unchecked.length}] ✓`);

      // Re-scan
      if (config.rescanInterval > 0 && (i+1) % config.rescanInterval === 0) {
        const fresh = [...document.querySelectorAll('input[data-purpose="progress-toggle-button"]')]
          .filter(b => !unchecked.includes(b) && isIncomplete(b));
        if (fresh.length) {
          log.info(`Re-scan: +${fresh.length} new`);
          unchecked.push(...fresh);
        }
      }
    } catch (err) {
      log.error(`Click error: ${err.message}`);
    }

    await sleep(i % 20 === 19 ? config.clickDelay * 3 : config.clickDelay);
  }

  send('DONE', { completed: done, total: unchecked.length });
  log.info(`Done! Completed ${done} lectures.`);
}

async function runAll() {
  if (_running) { log.warn('Already running.'); return; }
  _running = true;
  _paused  = false;
  _stopped = false;

  try {
    await expandSections();
    await forceLoadSections();
    await processCheckboxes();
  } catch (err) {
    log.error(`Fatal: ${err.message}`);
    send('ERROR', { text: err.message });
  } finally {
    _running = false;
  }
}

// ─── Message listener ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg) => {
  switch (msg.action) {
    case 'RUN':
      config.dryRun    = !!msg.dryRun;
      config.debugMode = !!msg.debugMode;
      runAll();
      break;
    case 'PAUSE':  _paused  = true;  break;
    case 'RESUME': _paused  = false; break;
    case 'STOP':   _stopped = true;  _paused = false; break;
  }
});
