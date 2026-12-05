/**
 * F9 — Constraints & budget detector.
 * Budget caps, hedged/range budgets (flagged Unclear), platform/stack limits,
 * and explicit restrictions ("no WordPress", "mobile only").
 */
import { MONEY_PATTERNS, HEDGED_BUDGET_REGEX, PLATFORM_RE } from '../../data/lexicons.js';

const RESTRICTION_RE =
  /\b(?:no|not|don'?t|never|avoid|without|except|only|must\s+not|cannot|can'?t|isn'?t|aren'?t)\s+[^,.;!?]{2,60}/i;

export function extractConstraints({ clauses, text }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;

    // 1. Budget / money — collect all pattern hits, keep the longest at each spot
    const moneyHits = [];
    for (const re of MONEY_PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(t)) !== null) {
        const clean = m[0].trim();
        if (clean) moneyHits.push({ text: clean, index: m.index + m[0].indexOf(clean) });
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

      const absStart = cl.start + hit.index;
      const absEnd = cl.start + hitEnd;
      const label = hit.text.replace(/\s+/g, ' ');
      const fullSrc = text || t;
      const contextWindow = fullSrc.slice(Math.max(0, absStart - 28), Math.min(fullSrc.length, absEnd + 28));
      const isHedged = HEDGED_BUDGET_REGEX.test(label) || HEDGED_BUDGET_REGEX.test(contextWindow);

      out.push({
        category: 'constraint',
        label,
        start: absStart,
        end: absEnd,
        isMoney: true,
        forceUnclear: isHedged,
        reason: isHedged
          ? `Approximate or undecided budget (“${label}”) — confirm an exact figure or hard cap.`
          : '',
      });
    }

    // 2. Explicit restrictions ("no WordPress", "mobile only") — extracted before platform
    // so negated platforms ("no WordPress") are not also emitted as positive platform picks.
    const rest = t.match(RESTRICTION_RE);
    let restSpan = null;
    if (rest) {
      const rStart = rest.index;
      const rEnd = rStart + rest[0].length;
      restSpan = [rStart, rEnd];
      const start = cl.start + rStart;
      let label = rest[0].trim().replace(/\s+/g, ' ');
      if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
      out.push({ category: 'constraint', label, start, end: start + rest[0].length });
    }

    // 3. Platform / stack (skip if fully inside a negation phrase like "no WordPress")
    const plat = t.match(PLATFORM_RE);
    if (plat) {
      const pStart = plat.index;
      const pEnd = pStart + plat[0].length;
      const negatedPrefix = t.slice(Math.max(0, pStart - 12), pStart);
      const isNegated = /\b(?:no|not|without|avoid|never)\s+$/i.test(negatedPrefix);
      const insideRestriction = restSpan && pStart >= restSpan[0] && pEnd <= restSpan[1] && isNegated;
      if (!insideRestriction) {
        const start = cl.start + pStart;
        out.push({
          category: 'constraint',
          label: `Platform: ${plat[0]}`,
          start,
          end: start + plat[0].length,
        });
      }
    }
  }
  return out;
}
