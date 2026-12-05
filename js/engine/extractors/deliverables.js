/**
 * F7 — Deliverables extractor.
 * Finds explicitly stated deliverables (nouns like "website", "logo",
 * or action + object clauses like "build a booking system").
 * Quote = an exact slice of the input, verified later by verify.js.
 */
import { DELIVERABLE_NOUN_RE, ACTION_VERBS, longestPhraseMatch } from '../../data/lexicons.js';

export function extractDeliverables({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    let label = null;
    let qStart = cl.start;
    let qEnd = cl.end;

    const noun = longestPhraseMatch(t, DELIVERABLE_NOUN_RE);
    if (noun) {
      // Leading article/type words only — deliberately NEVER style adjectives
      // ("modern", "simple"…): those are vague terms, flagged separately by F15,
      // so a Confirmed label can never smuggle vague wording into the brief.
      const npStart = Math.max(0, noun.index - 30);
      const np = t.slice(npStart, noun.index)
        .match(/(?:^|\s)((?:a|an|the|some|several|my|our|your|new|full[\s-]?stack|multi[\s-]?page|online|mobile|\d+[\s-]?page)\s+)*$/i);
      const lead = np ? np[0].trimStart() : '';
      label = (lead + noun.match).trim().replace(/\s+/g, ' ');
      // Prefer a tighter quote around the noun phrase when an action verb is present
      const act = t.match(ACTION_VERBS);
      if (act) {
        const from = t.lastIndexOf(' ', Math.max(0, noun.index - 1));
        qStart = cl.start + (from >= 0 ? from + 1 : 0);
        qEnd = cl.start + noun.index + noun.match.length;
      }
    } else if (ACTION_VERBS.test(t)) {
      label = t.trim().replace(/\s+/g, ' ');
    }

    if (!label) continue;
    if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';

    out.push({
      category: 'deliverable',
      label,
      start: qStart,
      end: qEnd,
    });
  }
  return out;
}
