/**
 * F10 — Dates & deadline extractor.
 * Explicit dates (formats) vs vague urgency words. Candidates carry `kind`:
 *  - 'date'     → a real date, can be Confirmed
 *  - 'relative' → "next week", "in 2 weeks" → always Unclear (cannot be scheduled)
 *  - 'urgency'  → "ASAP", "quickly" → always Unclear (never a fact)
 */
import { DATE_PATTERNS, RELATIVE_TIME_REGEX, URGENCY_REGEX } from '../../data/lexicons.js';

const MONTHY = /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;

export function extractDates({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    const seen = new Set();

    // Explicit dates
    for (const re of DATE_PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(t)) !== null) {
        const q = m[0].trim();
        if (!q || seen.has(q.toLowerCase())) continue;
        // Guard: "5 pages" style false positives are avoided by pattern design;
        // skip numeric matches with no month / separators / weekday context.
        if (!MONTHY.test(q) && !/\d[\/\-]\d/.test(q) && !/\d{4}-\d{2}-\d{2}/.test(q) && !/(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i.test(q)) continue;
        seen.add(q.toLowerCase());
        const start = cl.start + m.index;
        out.push({ category: 'date', label: `Deadline: ${q}`, start, end: start + q.length, kind: 'date' });
        if (re.lastIndex === m.index) re.lastIndex++;
      }
    }

    // Relative windows — real words, but not schedulable → Unclear
    RELATIVE_TIME_REGEX.lastIndex = 0;
    const rel = t.match(RELATIVE_TIME_REGEX);
    if (rel && !seen.has(rel[0].toLowerCase())) {
      seen.add(rel[0].toLowerCase());
      const start = cl.start + rel.index;
      out.push({
        category: 'date',
        label: `Vague deadline: ${rel[0]}`,
        start,
        end: start + rel[0].length,
        kind: 'relative',
        forceUnclear: true,
        reason: 'A relative window ("' + rel[0] + '") has no anchor date.',
      });
    }

    // Urgency words — never a fact → Unclear
    URGENCY_REGEX.lastIndex = 0;
    const urg = t.match(URGENCY_REGEX);
    if (urg && !seen.has(urg[0].toLowerCase())) {
      seen.add(urg[0].toLowerCase());
      const start = cl.start + urg.index;
      out.push({
        category: 'date',
        label: `Vague deadline: ${urg[0]}`,
        start,
        end: start + urg[0].length,
        kind: 'urgency',
        forceUnclear: true,
        reason: `"${urg[0]}" is urgency wording, not a date.`,
      });
    }
  }
  return out;
}
