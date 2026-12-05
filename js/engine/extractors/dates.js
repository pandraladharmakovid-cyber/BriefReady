/**
 * F10 — Dates & deadline extractor.
 * Explicit calendar dates vs unanchored weekdays, relative windows, and urgency words:
 *  - 'date'     → an explicit calendar date (day+month, ISO, or numeric date), can be Confirmed
 *  - 'relative' → "next week", "in 2 weeks", or bare weekday ("Friday") → always Unclear
 *  - 'urgency'  → "ASAP", "quickly" → always Unclear (never a fact)
 *
 * Uses span-overlap deduplication so "by 15 March" and "15 March" never emit duplicates.
 */
import { DATE_PATTERNS, RELATIVE_TIME_REGEX, WEEKDAY_REGEX, URGENCY_REGEX } from '../../data/lexicons.js';

const MONTHY = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;

export function extractDates({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    const covered = [];

    const overlapsCovered = (s, e) => covered.some(([cs, ce]) => s < ce && e > cs);

    // 1. Collect explicit calendar date hits and keep longest non-overlapping spans
    const explicitHits = [];
    for (const re of DATE_PATTERNS) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
      let m;
      while ((m = g.exec(t)) !== null) {
        const q = m[0].trim();
        if (!q) continue;
        if (!MONTHY.test(q) && !/\d[\/\-]\d/.test(q) && !/\d{4}-\d{2}-\d{2}/.test(q)) continue;
        const idx = m.index + m[0].indexOf(q);
        explicitHits.push({ text: q, start: idx, end: idx + q.length });
        if (m[0].length === 0) g.lastIndex += 1;
      }
    }
    explicitHits.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
    for (const hit of explicitHits) {
      if (overlapsCovered(hit.start, hit.end)) continue;
      covered.push([hit.start, hit.end]);
      out.push({
        category: 'date',
        label: `Deadline: ${hit.text}`,
        start: cl.start + hit.start,
        end: cl.start + hit.end,
        kind: 'date',
      });
    }

    // 2. Relative windows ("next week", "in 2 weeks") → always Unclear
    const relRe = new RegExp(RELATIVE_TIME_REGEX.source, 'gi');
    let rm;
    while ((rm = relRe.exec(t)) !== null) {
      const q = rm[0].trim();
      const s = rm.index + rm[0].indexOf(q);
      const e = s + q.length;
      if (!overlapsCovered(s, e)) {
        covered.push([s, e]);
        out.push({
          category: 'date',
          label: `Vague deadline: ${q}`,
          start: cl.start + s,
          end: cl.start + e,
          kind: 'relative',
          forceUnclear: true,
          reason: `A relative window (“${q}”) has no anchor calendar date.`,
        });
      }
      if (rm[0].length === 0) relRe.lastIndex += 1;
    }

    // 3. Bare weekdays without an adjacent calendar date ("Friday", "by Friday") → always Unclear
    const wdRe = new RegExp(WEEKDAY_REGEX.source, 'gi');
    let wm;
    while ((wm = wdRe.exec(t)) !== null) {
      const q = wm[0].trim();
      const s = wm.index + wm[0].indexOf(q);
      const e = s + q.length;
      // Skip if immediately followed by ", 15 March" / " 15 March" already captured above
      const after = t.slice(e, Math.min(t.length, e + 18));
      const attachedToExplicitDate = /^,?\s*\d{1,2}\b/.test(after) || overlapsCovered(s, e);
      if (!attachedToExplicitDate) {
        covered.push([s, e]);
        out.push({
          category: 'date',
          label: `Vague deadline: ${q}`,
          start: cl.start + s,
          end: cl.start + e,
          kind: 'relative',
          forceUnclear: true,
          reason: `Weekday wording (“${q}”) has no calendar date — confirm the exact date.`,
        });
      }
      if (wm[0].length === 0) wdRe.lastIndex += 1;
    }

    // 4. Urgency words ("ASAP", "quickly") → always Unclear
    const urgRe = new RegExp(URGENCY_REGEX.source, 'gi');
    let um;
    while ((um = urgRe.exec(t)) !== null) {
      const q = um[0].trim();
      const s = um.index + um[0].indexOf(q);
      const e = s + q.length;
      if (!overlapsCovered(s, e)) {
        covered.push([s, e]);
        out.push({
          category: 'date',
          label: `Vague deadline: ${q}`,
          start: cl.start + s,
          end: cl.start + e,
          kind: 'urgency',
          forceUnclear: true,
          reason: `“${q}” is urgency wording, not a calendar date.`,
        });
      }
      if (um[0].length === 0) urgRe.lastIndex += 1;
    }
  }
  return out;
}
