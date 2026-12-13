/**
 * F8 — Feature & functionality parser.
 * Finds STATED functional requirements only ("must include a contact form",
 * "with a shopping cart"). Marks generic verb-only clause fallbacks with
 * `isClauseFallback: true` so classify.js never duplicates a platform/date/budget
 * constraint ("Must work on mobile") as a second point.
 */
import { FEATURE_VERBS, DELIVERABLE_NOUN_RE, longestPhraseMatch } from '../../data/lexicons.js';

export function extractFeatures({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    // A requirement heading alone supplies no evidence of a feature.
    if (/^\s*(?:must(?:\s+|-)haves?|optional\s+features?)\s*:?\s*$/i.test(t)) continue;
    const hasVerb = FEATURE_VERBS.test(t);
    const withPhrase = /\bwith\s+(?:a|an|the)\s+/i.test(t);
    if (!hasVerb && !withPhrase) continue;

    let label = null;
    let qStart = cl.start;
    let qEnd = cl.end;
    let isClauseFallback = false;

    const withM = t.match(/\bwith\s+(?:a|an|the)\s+[^,.;!?]{2,60}/i);
    if (withM) {
      label = withM[0].trim().replace(/^with\s+/i, '').replace(/\s+/g, ' ');
      qStart = cl.start + withM.index;
      qEnd = qStart + withM[0].length;
    } else {
      const noun = longestPhraseMatch(t, DELIVERABLE_NOUN_RE);
      if (noun) {
        const lead = t.slice(Math.max(0, noun.index - 24), noun.index);
        const lm = lead.match(/(?:^|\s)((?:a|an|the|some|each|every|online|mobile|contact|photo|search|user|admin)\s+)*$/i);
        const prefix = lm ? lm[0].trimStart() : '';
        label = (prefix + ' ' + noun.match).trim().replace(/\s+/g, ' ');
        qStart = cl.start + Math.max(0, noun.index - prefix.length - 1);
        qEnd = cl.start + noun.index + noun.match.length;
      } else {
        label = t.trim().replace(/\s+/g, ' ');
        isClauseFallback = true;
      }
    }

    if (!label) continue;
    if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
    out.push({ category: 'feature', label, start: qStart, end: qEnd, isClauseFallback });
  }
  return out;
}
