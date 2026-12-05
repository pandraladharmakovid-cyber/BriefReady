/**
 * F7 — Deliverables extractor.
 * Finds explicitly stated deliverables (nouns like "website", "logo",
 * or action-verb clauses when no timing/budget/restriction owns the clause).
 * Pronoun-object clauses ("Make it clean") are forced Unclear so they can
 * never enter the brief as Confirmed unless explicitly promoted by the user.
 * Pure deadline/budget clauses ("Need it live by 15 March") are excluded.
 */
import {
  DELIVERABLE_NOUN_RE,
  ACTION_VERBS,
  DATE_PATTERNS,
  RELATIVE_TIME_REGEX,
  WEEKDAY_REGEX,
  URGENCY_REGEX,
  MONEY_PATTERNS,
  longestPhraseMatch,
} from '../../data/lexicons.js';

const TIMING_OR_STATUS_ONLY_RE =
  /\b(?:live|ready|done|finished|delivered|completed|launched)\s+(?:by|before|until|on|in)\b|\b(?:talk|discuss)\s+(?:budget|price|pricing|timeline)\b/i;

const PRONOUN_OBJECT_RE =
  /\b(?:build|create|design|develop|make|need|want|require|keep)\s+(?:it|this|that|them|everything|something)\b/i;

function hasTimingOrMoneySignal(t) {
  if (TIMING_OR_STATUS_ONLY_RE.test(t)) return true;
  if (DATE_PATTERNS.some((re) => new RegExp(re.source, 'i').test(t))) return true;
  if (new RegExp(RELATIVE_TIME_REGEX.source, 'i').test(t)) return true;
  if (new RegExp(WEEKDAY_REGEX.source, 'i').test(t)) return true;
  if (new RegExp(URGENCY_REGEX.source, 'i').test(t)) return true;
  if (MONEY_PATTERNS.some((re) => new RegExp(re.source, 'i').test(t))) return true;
  return false;
}

export function extractDeliverables({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    let label = null;
    let qStart = cl.start;
    let qEnd = cl.end;
    let forceUnclear = false;
    let reason = '';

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
      const act = t.match(ACTION_VERBS);
      if (act) {
        const from = t.lastIndexOf(' ', Math.max(0, noun.index - 1));
        qStart = cl.start + (from >= 0 ? from + 1 : 0);
        qEnd = cl.start + noun.index + noun.match.length;
      }
    } else if (ACTION_VERBS.test(t) && !hasTimingOrMoneySignal(t)) {
      label = t.trim().replace(/\s+/g, ' ');
      if (PRONOUN_OBJECT_RE.test(t)) {
        forceUnclear = true;
        reason = 'Refers to “it/this” without naming a concrete deliverable.';
      }
    }

    if (!label) continue;
    if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';

    const item = {
      category: 'deliverable',
      label,
      start: qStart,
      end: qEnd,
    };
    if (forceUnclear) {
      item.forceUnclear = true;
      item.reason = reason;
    }
    out.push(item);
  }
  return out;
}
