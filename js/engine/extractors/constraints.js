/**
 * F9 — Constraints & budget detector.
 * Budget caps, platform/stack limits, and explicit restrictions
 * ("no WordPress", "mobile only"). Regex + lexicon based.
 */
import { MONEY_PATTERNS, PLATFORM_RE } from '../../data/lexicons.js';

const RESTRICTION_RE =
  /\b(?:no|not|don'?t|never|avoid|without|except|only|must\s+not|cannot|can'?t|isn'?t|aren'?t)\s+[^,.;!?]{2,60}/i;

export function extractConstraints({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;

    // Budget / money — collect all pattern hits, keep the longest at each spot
    // (patterns overlap: "$500" sits inside "under $500" inside "Budget under $500")
    const moneyHits = [];
    for (const re of MONEY_PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(t)) !== null) {
        moneyHits.push({ text: m[0], index: m.index });
        if (m[0].length === 0) re.lastIndex += 1;
      }
    }
    moneyHits.sort((a, b) => b.text.length - a.text.length || a.index - b.index);
    const covered = [];
    for (const hit of moneyHits) {
      const hitEnd = hit.index + hit.text.length;
      const overlaps = covered.some(([s, e]) => hit.index < e && hitEnd > s);
      if (overlaps) continue;
      covered.push([hit.index, hitEnd]);
      out.push({
        category: 'constraint',
        label: hit.text.trim().replace(/\s+/g, ' '),
        start: cl.start + hit.index,
        end: cl.start + hitEnd,
      });
    }

    // Platform / stack
    const plat = t.match(PLATFORM_RE);
    if (plat) {
      const start = cl.start + plat.index;
      out.push({
        category: 'constraint',
        label: `Platform: ${plat[0]}`,
        start,
        end: start + plat[0].length,
      });
    }

    // Restrictions
    const rest = t.match(RESTRICTION_RE);
    if (rest) {
      const start = cl.start + rest.index;
      let label = rest[0].trim().replace(/\s+/g, ' ');
      if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
      out.push({ category: 'constraint', label, start, end: start + rest[0].length });
    }
  }
  return out;
}
