/**
 * @file options.js
 * @description Options page logic — load/save settings via chrome.storage.sync.
 */

'use strict';

const FIELDS = [
  'clickDelay', 'scrollDelay', 'expandDelay', 'scrollStepDelay',
  'scrollSteps', 'scrollStepSize', 'expandRetries', 'rescanInterval',
];

const DEFAULTS = {
  clickDelay: 180, scrollDelay: 80, expandDelay: 400, scrollStepDelay: 100,
  scrollSteps: 130, scrollStepSize: 1900, expandRetries: 10, rescanInterval: 50,
};

// Load saved values
chrome.storage.sync.get(FIELDS, (stored) => {
  for (const key of FIELDS) {
    const el = document.getElementById(key);
    if (el) el.value = stored[key] ?? DEFAULTS[key];
  }
});

// Save
document.getElementById('saveBtn').addEventListener('click', () => {
  const data = {};
  for (const key of FIELDS) {
    const el = document.getElementById(key);
    if (el) data[key] = Number(el.value);
  }

  chrome.storage.sync.set(data, () => {
    const msg = document.getElementById('savedMsg');
    msg.classList.add('show');
    setTimeout(() => msg.classList.remove('show'), 2000);
  });
});

// Reset
document.getElementById('resetBtn').addEventListener('click', () => {
  for (const key of FIELDS) {
    const el = document.getElementById(key);
    if (el) el.value = DEFAULTS[key];
  }
});
