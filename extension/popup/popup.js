/**
 * @file popup.js
 * @description Chrome extension popup controller.
 *              Communicates with the content script via chrome.tabs.sendMessage.
 */

'use strict';

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const btnRun        = document.getElementById('btnRun');
const btnPause      = document.getElementById('btnPause');
const btnResume     = document.getElementById('btnResume');
const btnStop       = document.getElementById('btnStop');
const statusDot     = document.getElementById('statusDot');
const statusText    = document.getElementById('statusText');
const etaText       = document.getElementById('etaText');
const progressFill  = document.getElementById('progressFill');
const progressDone  = document.getElementById('progressDone');
const progressTotal = document.getElementById('progressTotal');
const logArea       = document.getElementById('logArea');
const dryRunToggle  = document.getElementById('dryRunToggle');
const debugToggle   = document.getElementById('debugToggle');
const optionsLink   = document.getElementById('optionsLink');

// ─── State ────────────────────────────────────────────────────────────────────

let running = false;
let paused  = false;

// ─── Persistence ──────────────────────────────────────────────────────────────

chrome.storage.sync.get(['dryRun', 'debugMode'], ({ dryRun, debugMode }) => {
  dryRunToggle.checked = !!dryRun;
  debugToggle.checked  = !!debugMode;
});

dryRunToggle.addEventListener('change', () =>
  chrome.storage.sync.set({ dryRun: dryRunToggle.checked })
);
debugToggle.addEventListener('change', () =>
  chrome.storage.sync.set({ debugMode: debugToggle.checked })
);

// ─── Logging ──────────────────────────────────────────────────────────────────

function addLog(msg, type = 'info') {
  const p = document.createElement('p');
  p.className = `log-line${type === 'ok' ? ' log-ok' : type === 'warn' ? ' log-warn' : type === 'err' ? ' log-err' : ''}`;
  p.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logArea.appendChild(p);
  logArea.scrollTop = logArea.scrollHeight;
}

// ─── UI state machines ────────────────────────────────────────────────────────

function setStatus(state) {
  statusDot.className = `status-dot ${state}`;
  statusText.textContent = {
    ready:   'Ready',
    active:  'Running…',
    paused:  'Paused',
    done:    'Complete',
    error:   'Error',
    stopped: 'Stopped',
  }[state] || state;
}

function updateProgress(done, total, eta = '') {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  progressFill.style.width = `${pct}%`;
  progressDone.textContent  = `${done} completed`;
  progressTotal.textContent = total > 0 ? `${total} total` : '— total';
  etaText.textContent       = eta ? `ETA ${eta}` : '';
}

function setBtnState({ run, pause, resume, stop }) {
  btnRun.disabled    = !run;
  btnPause.disabled  = !pause;
  btnResume.disabled = !resume;
  btnStop.disabled   = !stop;
}

// ─── Messaging ────────────────────────────────────────────────────────────────

async function sendToContent(action, payload = {}) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    addLog('No active tab found.', 'err');
    return;
  }
  try {
    chrome.tabs.sendMessage(tab.id, { action, ...payload });
  } catch (err) {
    addLog(`Message failed: ${err.message}`, 'err');
  }
}

// ─── Button handlers ──────────────────────────────────────────────────────────

btnRun.addEventListener('click', async () => {
  running = true;
  paused  = false;

  setStatus('active');
  setBtnState({ run: false, pause: true, resume: false, stop: true });
  updateProgress(0, 0);
  logArea.innerHTML = '';
  addLog('Starting automation…');

  const dryRun   = dryRunToggle.checked;
  const debugMode = debugToggle.checked;

  await sendToContent('RUN', { dryRun, debugMode });
});

btnPause.addEventListener('click', async () => {
  paused = true;
  setStatus('paused');
  setBtnState({ run: false, pause: false, resume: true, stop: true });
  addLog('Paused.', 'warn');
  await sendToContent('PAUSE');
});

btnResume.addEventListener('click', async () => {
  paused = false;
  setStatus('active');
  setBtnState({ run: false, pause: true, resume: false, stop: true });
  addLog('Resumed.');
  await sendToContent('RESUME');
});

btnStop.addEventListener('click', async () => {
  running = false;
  paused  = false;
  setStatus('stopped');
  setBtnState({ run: true, pause: false, resume: false, stop: false });
  addLog('Stopped by user.', 'warn');
  await sendToContent('STOP');
});

// Options link
optionsLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

// ─── Messages from content script ────────────────────────────────────────────

chrome.runtime.onMessage.addListener((msg) => {
  switch (msg.type) {
    case 'LOG':
      addLog(msg.text, msg.level || 'info');
      break;

    case 'PROGRESS':
      updateProgress(msg.done, msg.total, msg.eta || '');
      break;

    case 'DONE':
      running = false;
      setStatus('done');
      setBtnState({ run: true, pause: false, resume: false, stop: false });
      addLog(`Done! ${msg.completed} lectures completed.`, 'ok');
      updateProgress(msg.completed, msg.total);
      break;

    case 'ERROR':
      setStatus('error');
      addLog(`Error: ${msg.text}`, 'err');
      break;
  }
});
