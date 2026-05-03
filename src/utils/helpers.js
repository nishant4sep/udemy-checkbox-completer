/**
 * @file helpers.js
 * @description Shared utility functions used across all entry points.
 */

'use strict';

/**
 * Promise-based sleep.
 * @param {number} ms - Milliseconds to wait.
 * @returns {Promise<void>}
 */
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Clamp a number within an inclusive [min, max] range.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, value));

/**
 * Smoothly scroll an element by a given amount.
 * Falls back to instant scroll if the element is not scrollable.
 *
 * @param {Element} el
 * @param {number} amount - Pixels to add to scrollTop.
 */
export function scrollElement(el, amount) {
  if (!el) return;
  el.scrollTop += amount;
}

/**
 * Find the curriculum sidebar. Udemy renders it as <aside>.
 * Falls back to document.scrollingElement for edge cases.
 *
 * @returns {Element}
 */
export function getSidebar() {
  return document.querySelector('aside') || document.scrollingElement;
}

/**
 * Format elapsed milliseconds as a human-readable string.
 * @param {number} ms
 * @returns {string} e.g. "2m 34s"
 */
export function formatElapsed(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/**
 * Estimate remaining time based on items processed and elapsed time.
 * @param {number} done
 * @param {number} total
 * @param {number} elapsedMs
 * @returns {string}
 */
export function estimateRemaining(done, total, elapsedMs) {
  if (done === 0) return '—';
  const msPerItem = elapsedMs / done;
  const remaining = (total - done) * msPerItem;
  return formatElapsed(remaining);
}

/**
 * Safe querySelector that returns null instead of throwing.
 * @param {string} selector
 * @param {Element|Document} root
 * @returns {Element|null}
 */
export function qs(selector, root = document) {
  try {
    return root.querySelector(selector);
  } catch {
    return null;
  }
}

/**
 * Safe querySelectorAll that always returns an array.
 * @param {string} selector
 * @param {Element|Document} root
 * @returns {Element[]}
 */
export function qsa(selector, root = document) {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    return [];
  }
}
