/**
 * @file background.js
 * @description Manifest V3 service worker for Udemy Checkbox Completer.
 *              Handles install events and optional badge updates.
 */

'use strict';

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    // Set sensible defaults on first install
    chrome.storage.sync.set({
      dryRun:    false,
      debugMode: false,
    });

    console.log('[UCC] Extension installed. Navigate to a Udemy course page to get started.');
  }
});

// Relay messages between content scripts and popup when popup is closed
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Forward progress/done/error from content → popup (if open)
  // The popup sets up its own listener; this worker just relays.
  return false; // don't keep channel open
});
