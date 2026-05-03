/**
 * @file notifications.js
 * @description Injects a non-intrusive floating status banner into the page
 *              to give real-time feedback without requiring DevTools to be open.
 */

'use strict';

const TOAST_ID = '__ucc_toast__';
const BAR_ID   = '__ucc_bar__';

const COLORS = {
  info:    { bg: '#1c1c2e', border: '#7c3aed', text: '#e2d9f3' },
  success: { bg: '#052e16', border: '#16a34a', text: '#bbf7d0' },
  warning: { bg: '#2d1a00', border: '#d97706', text: '#fde68a' },
  error:   { bg: '#2d0a0a', border: '#dc2626', text: '#fecaca' },
};

export class NotificationUI {
  constructor() {
    this._ensureToast();
    this._ensureProgressBar();
  }

  /**
   * Display a status message toast.
   * @param {string} message
   * @param {'info'|'success'|'warning'|'error'} type
   * @param {number} duration - Auto-hide after ms. 0 = persist.
   */
  show(message, type = 'info', duration = 4000) {
    const toast = document.getElementById(TOAST_ID);
    if (!toast) return;

    const c = COLORS[type] || COLORS.info;

    Object.assign(toast.style, {
      background:   c.bg,
      border:       `1px solid ${c.border}`,
      color:        c.text,
      opacity:      '1',
      transform:    'translateY(0)',
    });

    toast.textContent = message;

    if (this._hideTimer) clearTimeout(this._hideTimer);
    if (duration > 0) {
      this._hideTimer = setTimeout(() => this._fadeOut(toast), duration);
    }
  }

  /**
   * Update the progress bar at the bottom of the toast.
   * @param {number} done
   * @param {number} total
   */
  updateProgress(done, total) {
    const bar = document.getElementById(BAR_ID);
    if (!bar) return;

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    bar.style.width = `${pct}%`;
    bar.setAttribute('title', `${done} / ${total} (${pct}%)`);
  }

  // ─── Private ───────────────────────────────────────────────────────────────

  _ensureToast() {
    if (document.getElementById(TOAST_ID)) return;

    const toast = document.createElement('div');
    toast.id = TOAST_ID;

    Object.assign(toast.style, {
      position:       'fixed',
      bottom:         '24px',
      right:          '24px',
      zIndex:         '2147483647',
      padding:        '12px 18px 20px',
      borderRadius:   '10px',
      fontFamily:     'ui-monospace, monospace',
      fontSize:       '13px',
      fontWeight:     '500',
      maxWidth:       '340px',
      boxShadow:      '0 8px 32px rgba(0,0,0,0.5)',
      transition:     'opacity 0.4s ease, transform 0.4s ease',
      opacity:        '0',
      transform:      'translateY(12px)',
      pointerEvents:  'none',
      userSelect:     'none',
    });

    document.body.appendChild(toast);
  }

  _ensureProgressBar() {
    const toast = document.getElementById(TOAST_ID);
    if (!toast || document.getElementById(BAR_ID)) return;

    const track = document.createElement('div');
    Object.assign(track.style, {
      position:      'absolute',
      bottom:        '6px',
      left:          '12px',
      right:         '12px',
      height:        '4px',
      borderRadius:  '2px',
      background:    'rgba(255,255,255,0.15)',
      overflow:      'hidden',
    });

    const bar = document.createElement('div');
    bar.id = BAR_ID;
    Object.assign(bar.style, {
      height:         '100%',
      width:          '0%',
      background:     '#7c3aed',
      borderRadius:   '2px',
      transition:     'width 0.3s ease',
    });

    track.appendChild(bar);
    toast.appendChild(track);
  }

  _fadeOut(el) {
    el.style.opacity   = '0';
    el.style.transform = 'translateY(12px)';
  }
}
