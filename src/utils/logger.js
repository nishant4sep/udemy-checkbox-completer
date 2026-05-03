/**
 * @file logger.js
 * @description Lightweight structured console logger with level filtering
 *              and optional timestamps.
 */

'use strict';

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const PREFIX = '[UCC]';

export class Logger {
  /**
   * @param {boolean} debugMode - When false, debug messages are suppressed.
   */
  constructor(debugMode = false) {
    this.debugMode = debugMode;
  }

  debug(...args) {
    if (this.debugMode) {
      console.debug(`${PREFIX}`, ...args);
    }
  }

  info(...args) {
    console.log(`${PREFIX}`, ...args);
  }

  warn(...args) {
    console.warn(`${PREFIX}`, ...args);
  }

  error(...args) {
    console.error(`${PREFIX}`, ...args);
  }

  /** Log a section divider for readability */
  divider(label = '') {
    const line = '─'.repeat(40);
    console.log(`${PREFIX} ${line}`);
    if (label) console.log(`${PREFIX}  ${label}`);
    console.log(`${PREFIX} ${line}`);
  }
}
