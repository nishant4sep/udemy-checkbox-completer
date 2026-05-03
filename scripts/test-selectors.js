/**
 * @file test-selectors.js
 * @description Paste this into Chrome DevTools console on any Udemy course page
 *              to verify selector counts without running the full automation.
 *
 * This file is also runnable as a Node.js script for documentation purposes.
 */

(function testSelectors() {
  'use strict';

  const SELECTORS = {
    'Checkbox (primary)':    'input[data-purpose="progress-toggle-button"]',
    'Collapsed sections':    'button[aria-expanded="false"]',
    'Expanded sections':     'button[aria-expanded="true"]',
    'Sidebar':               'aside',
  };

  console.group('[UCC] Selector Diagnostic');

  for (const [name, selector] of Object.entries(SELECTORS)) {
    const els = document.querySelectorAll(selector);
    console.log(`${name.padEnd(25)} → ${els.length} found`);
  }

  // Detailed checkbox breakdown
  const boxes = [...document.querySelectorAll('input[data-purpose="progress-toggle-button"]')];
  const incomplete = boxes.filter(b => {
    const lbl = (b.getAttribute('aria-label') || '').toLowerCase();
    return lbl.includes('as complete') && !lbl.includes('as incomplete');
  });
  const complete = boxes.filter(b => {
    const lbl = (b.getAttribute('aria-label') || '').toLowerCase();
    return lbl.includes('as incomplete');
  });

  console.log('');
  console.log(`Total checkboxes  : ${boxes.length}`);
  console.log(`  → Incomplete    : ${incomplete.length}  (will be clicked)`);
  console.log(`  → Complete      : ${complete.length}   (will be skipped)`);
  console.log(`  → Unclassified  : ${boxes.length - incomplete.length - complete.length}`);

  console.groupEnd();
})();
