/**
 * Pipeline stage 5 — Verify (Improvement A, F13).
 * Every cited quote must be an exact substring of its source message at the
 * claimed offsets. Any item that fails is downgraded and is NEVER shown as Confirmed.
 */

export function verifyQuote(quote, text) {
  if (!quote || typeof quote.text !== 'string' || !quote.text) return false;
  if (typeof text !== 'string') return false;
  const { start, end } = quote;
  if (!Number.isInteger(start) || !Number.isInteger(end)) return false;
  if (start < 0 || end > text.length || end <= start) return false;
  if (text.slice(start, end) !== quote.text) return false;
  return text.includes(quote.text);
}

export function verifyPoints(points, text) {
  return points.map((p) => {
    const srcText = typeof p.sourceText === 'string' ? p.sourceText : text;
    if (!p.quote) {
      return p.status === 'confirmed'
        ? { ...p, status: 'unclear', reason: 'No verifiable quote — downgraded.', quote: null }
        : p;
    }
    if (!verifyQuote(p.quote, srcText)) {
      return {
        ...p,
        status: 'unclear',
        reason: 'Citation could not be verified against the original — downgraded.',
        quote: null,
      };
    }
    return p;
  });
}

export function verifyDecisions(decisions, text) {
  return decisions.map((d) => {
    const srcText = typeof d.sourceText === 'string' ? d.sourceText : text;
    if (d.status === 'confirmed' && !verifyQuote(d.quote, srcText)) {
      return { ...d, status: 'unclear', reason: 'Citation could not be verified — downgraded.', quote: null };
    }
    if (d.status === 'unclear' && d.quote && !verifyQuote(d.quote, srcText)) {
      return { ...d, quote: null };
    }
    return d;
  });
}
