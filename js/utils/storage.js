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

/** Turning it on stores the current draft immediately; turning it off removes the saved copy. */
export function setEnabled(on) {
  if (!on) discardDraft();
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

export function discardDraft() { safeRemove(KEY_DRAFT); }

export function loadDraft() {
  if (!isEnabled()) return null;
  const raw = safeGet(KEY_DRAFT);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw);
    const a = draft?.analysis;
    if (!a?.ok || typeof draft.raw !== 'string' || draft.raw !== a.text) return null;
    const lists = [a.points, a.decisions, a.vagueFlags, a.contradictions, a.questions,
      a.thread, a.checklist, a.brief?.fields];
    if (!lists.every(list => Array.isArray(list) && list.every(x => x && typeof x === 'object'))) return null;
    return draft;
  } catch {
    return null;
  }
}

/** Clear-data button: removes everything this app ever stored. */
export function clearAll() {
  safeRemove(KEY_DRAFT);
  safeRemove(KEY_ENABLED);
}
