/**
 * F39 — Accessible keyboard navigation & announcements.
 * Focus management after actions, a persistent polite live region for
 * non-toast announcements, and a lightweight accessible-name audit.
 */
const live = () => document.getElementById('live-region');

/** Announce a message to screen readers without showing a toast. */
export function announce(message) {
  const region = live();
  if (!region) return;
  region.textContent = '';
  // Re-set on next frame so repeated identical messages are re-announced
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}

/** Move focus to a section heading (used after Analyse and on filter changes). */
export function focusSection(id) {
  const node = document.getElementById(id);
  if (!node) return;
  if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1');
  node.focus({ preventScroll: false });
}

/**
 * Keyboard shortcuts + a one-time accessible-name audit.
 *  - Ctrl/Cmd + Enter anywhere runs the primary action (delegated by main.js)
 *  - Interactive elements without an accessible name are logged once (dev aid)
 */
export function initA11y({ onAnalyseShortcut }) {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onAnalyseShortcut) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'TEXTAREA' || tag === 'INPUT') return; // handled locally there
      e.preventDefault();
      onAnalyseShortcut();
    }
  });

  // One-time audit: flag controls with no accessible name (console only)
  requestAnimationFrame(() => {
    const controls = document.querySelectorAll('button, a[href], input, select, textarea');
    const unnamed = [];
    controls.forEach((c) => {
      const name =
        (c.getAttribute('aria-label') || '').trim() ||
        (c.textContent || '').trim() ||
        (c.labels && c.labels.length ? c.labels[0].textContent.trim() : '') ||
        (c.getAttribute('title') || '').trim();
      if (!name) unnamed.push(c.outerHTML.slice(0, 80));
    });
    if (unnamed.length) {
      console.warn('[BriefReady a11y] controls without accessible names:', unnamed);
    }
  });
}
