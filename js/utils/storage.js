/**
 * F37 — Local auto-save, strictly OPT-IN (off by default for privacy).
 * This is the ONLY module in the app allowed to touch browser storage —
 * tests/privacy.test.js enforces that rule.
 */
const KEY_ENABLED = 'briefready:autosave-enabled';
const KEY_DRAFT = 'briefready:draft';

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // storage blocked (private mode / policy) — degrade silently
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* nothing to do */
  }
}

export function isEnabled() {
  return safeGet(KEY_ENABLED) === '1';
}

/** Turning it on stores the current draft immediately; turning it off keeps data until Clear. */
export function setEnabled(on) {
  safeSet(KEY_ENABLED, on ? '1' : '0');
  return isEnabled();
}

/** Save {raw, analysis} — called after each analysis while enabled. */
export function saveDraft(draft) {
  if (!isEnabled()) return false;
  try {
    return safeSet(KEY_DRAFT, JSON.stringify(draft));
  } catch {
    return false; // circular / too large — never crash the app for a draft
  }
}

export function loadDraft() {
  const raw = safeGet(KEY_DRAFT);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    return draft && typeof draft.raw === 'string' && draft.analysis ? draft : null;
  } catch {
    return null;
  }
}

/** Clear-data button: removes everything this app ever stored. */
export function clearAll() {
  safeRemove(KEY_DRAFT);
  safeRemove(KEY_ENABLED);
}
