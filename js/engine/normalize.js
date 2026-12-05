/**
 * Pipeline stage 1 — Normalise.
 * Deliberately performs NO character substitution: every offset produced
 * downstream is an offset into the exact text the user pasted, so any quote
 * can be located in the original (F6, F13).
 */
export function normalize(raw) {
  const text = typeof raw === 'string' ? raw : '';
  return {
    text,
    isEmpty: text.trim().length === 0,
    charCount: text.length,
    lineCount: text ? text.split(/\r\n|\r|\n/).length : 0,
  };
}
