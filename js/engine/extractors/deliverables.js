/**
 * F7 — Deliverables extractor.
 * Finds explicitly stated deliverables (nouns like "website", "logo",
 * or action-verb clauses when no timing/budget/responsibility owns the clause).
 * Preserves clause-level and sentence-opener hedge signals ("Also maybe a website",
 * "Perhaps an online store later", "Possibly a landing page", "We might need a mobile app",
 * "If possible, add a blog section") so tentative scope is NEVER Confirmed.
 */
import {
  DELIVERABLE_NOUN_RE,
  ACTION_VERBS,
  CONDITIONAL_REGEX,
  DEFERRED_SCOPE_REGEX,
  SENTENCE_CONDITIONAL_PREFIX_RE,
  HEDGED_COUNT_REGEX,
  DATE_PATTERNS,
  RELATIVE_TIME_REGEX,
  WEEKDAY_REGEX,
  URGENCY_REGEX,
  MONEY_PATTERNS,
  DONE_REGEX,
  longestPhraseMatch,
} from '../../data/lexicons.js';

const TIMING_OR_STATUS_ONLY_RE =
  /\b(?:live|ready|done|finished|delivered|completed|launched)\s+(?:by|before|until|on|in)\b|\b(?:talk|discuss)\s+(?:budget|price|pricing|timeline)\b/i;

const RESPONSIBILITY_HANDOFF_CLAUSE_RE =
  /^\s*(?:(?:or|and|but)\s+)?(?:(?:maybe|perhaps|possibly)\s+)?(?:client|you|your\s+team|we|i|our\s+team|the\s+team|customer|they|writer|designer|developer|agency)\s+(?:will|shall|should|must|can|could|might|may)\s+(?:provide|supply|write|source|approve|own|host|buy|pay|manage|handle|send|record)\b/i;

const PRONOUN_OBJECT_RE =
  /\b(?:build|create|design|develop|make|need|want|require|keep)\s+(?:it|this|that|them|everything|something)\b/i;

function trimClauseOffsets(cl) {
  const m = cl.text.match(/^\s*([\s\S]*?)\s*[.!?]*\s*$/);
  if (!m || !m[1]) return { start: cl.start, end: cl.end };
  const idx = cl.text.indexOf(m[1]);
  return { start: cl.start + idx, end: cl.start + idx + m[1].length };
}

function hasTimingOrMoneySignal(t) {
  if (TIMING_OR_STATUS_ONLY_RE.test(t) || DONE_REGEX.test(t)) return true;
  if (DATE_PATTERNS.some((re) => new RegExp(re.source, 'i').test(t))) return true;
  if (new RegExp(RELATIVE_TIME_REGEX.source, 'i').test(t)) return true;
  if (new RegExp(WEEKDAY_REGEX.source, 'i').test(t)) return true;
  if (new RegExp(URGENCY_REGEX.source, 'i').test(t)) return true;
  if (MONEY_PATTERNS.some((re) => new RegExp(re.source, 'i').test(t))) return true;
  return false;
}

export function extractDeliverables({ clauses, sentences = [] }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;

    if (RESPONSIBILITY_HANDOFF_CLAUSE_RE.test(t)) continue;
    if (DONE_REGEX.test(t)) continue;

    const enclosingSent = sentences.find((s) => cl.start >= s.start && cl.end <= s.end);
    const hasSentConditionalPrefix = enclosingSent
      ? SENTENCE_CONDITIONAL_PREFIX_RE.test(enclosingSent.text)
      : false;
    const isClauseTentative =
      hasSentConditionalPrefix || CONDITIONAL_REGEX.test(t) || DEFERRED_SCOPE_REGEX.test(t);

    let label = null;
    let qStart = cl.start;
    let qEnd = cl.end;
    let forceUnclear = false;
    let reason = '';

    const noun = longestPhraseMatch(t, DELIVERABLE_NOUN_RE);
    if (noun) {
      // Leading article/type/count words only — deliberately NEVER style adjectives
      // ("modern", "simple"…): those are vague terms, flagged separately by F15,
      // so a Confirmed label can never smuggle vague wording into the brief.
      const npStart = Math.max(0, noun.index - 30);
      const np = t.slice(npStart, noun.index)
        .match(/(?:^|\s)((?:a|an|the|some|several|my|our|your|new|full[\s-]?stack|multi[\s-]?page|online|mobile|\d+(?:[\s-]?pages?)?)\s+)*$/i);
      const lead = np ? np[0].trimStart() : '';
      label = (lead + noun.match).trim().replace(/\s+/g, ' ');

      const isHedgedPageCount = /^pages?$/i.test(noun.match) && HEDGED_COUNT_REGEX.test(t);
      if (isClauseTentative || isHedgedPageCount) {
        // Keep the enclosing clause (or leading conditional sentence) as the citation so hedge words stay visible in the quote
        const trimmed = trimClauseOffsets(hasSentConditionalPrefix && enclosingSent ? enclosingSent : cl);
        qStart = trimmed.start;
        qEnd = trimmed.end;
        forceUnclear = true;
        reason = isHedgedPageCount
          ? 'Approximate or range page count — confirm the exact number of pages.'
          : DEFERRED_SCOPE_REGEX.test(t)
            ? 'Deferred or later-phase wording — confirm whether this belongs in v1 scope.'
            : 'Tentative or optional wording (“maybe / perhaps / might / if”) — confirm whether this is required.';
      } else {
        const leadStart = noun.index - lead.length;
        if (leadStart >= 0 && (lead || ACTION_VERBS.test(t))) {
          qStart = cl.start + leadStart;
          qEnd = cl.start + noun.index + noun.match.length;
        }
      }
    } else if (ACTION_VERBS.test(t) && !hasTimingOrMoneySignal(t)) {
      label = t.trim().replace(/\s+/g, ' ');
      if (PRONOUN_OBJECT_RE.test(t)) {
        forceUnclear = true;
        reason = 'Refers to “it/this” without naming a concrete deliverable.';
      } else if (isClauseTentative) {
        forceUnclear = true;
        reason = 'Tentative or optional wording — confirm whether this is required.';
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
