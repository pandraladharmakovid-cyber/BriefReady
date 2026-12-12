/**
 * F7 — Deliverables extractor.
 *   - Extracts explicitly stated deliverables (singular & plural nouns: "3 logos", "2 banners",
 *     "a website", "a contact form", "a blog").
 *   - Also extracts secondary counted scope/deliverable items inside the same clause
 *     (e.g. "5 pages" inside "a website with 5 pages") without duplicating compound
 *     noun phrases ("a 5-page website").
 *   - Strips leading request verbs ("I need ", "Please create ") from fallback quotes so
 *     citations stay tidy while preserving 100% exact character offsets.
 *   - Preserves clause- and sentence-level hedge phrases ("Also maybe a website",
 *     "Perhaps an online store later", "Subject to approval, add a blog", "Shayad a blog")
 *     so tentative scope is NEVER Confirmed.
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
  HINGLISH_CONTENT_HANDOFF_RE,
  longestPhraseMatch,
} from '../../data/lexicons.js';

const TIMING_OR_STATUS_ONLY_RE =
  /\b(?:live|ready|done|finished|delivered|completed|launched)\s+(?:by|before|until|on|in)\b|\b(?:talk|discuss)\s+(?:budget|price|pricing|timeline)\b/i;

const RESPONSIBILITY_HANDOFF_CLAUSE_RE =
  /^\s*(?:(?:or|and|but|aur)\s+)?(?:(?:maybe|perhaps|possibly|shayad)\s+)?(?:client|you|your\s+team|we|i|our\s+team|the\s+team|customer|they|writer|designer|developer|agency)\s+(?:will|shall|should|must|can|could|might|may)\s+(?:provide|supply|write|source|approve|own|host|buy|pay|manage|handle|send|record)\b/i;

const PRONOUN_OBJECT_RE =
  /\b(?:build|create|design|develop|make|need|want|require|keep)\s+(?:it|this|that|them|everything|something)\b/i;
const NEGATED_GENERIC_ACTION_RE =
  /^\s*(?:(?:i|we|you|they|client|customer)\s+)?(?:do\s+not|don['’]?t|does\s+not|doesn['’]?t|no\s+longer|cannot|can['’]?t)\s+(?:need|want|require|add|include|build|make|create|use|choose)\b/i;

const GENERIC_UNIT_NOUN_RE = /^(?:pages?|screens?|slides?)$/i;

const COUNT_OR_SCOPE_LEAD_RE =
  /\b(?:\d+(?:\s*(?:to|or|–|—|-)\s*\d+)?|single|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch|multi|several|some|few)\s*[- ]?$/i;

const SECONDARY_COUNTED_DELIV_RE =
  /\b(?:(?:around|about|roughly|approx(?:imately|\.)?|circa|ballpark|lagbhag|takreeban|at\s+least|kam\s+se\s+kam|up\s+to)\s+)?\d+(?:\s*(?:to|or|–|—|-)\s*\d+)?\s+(?:landing\s+pages?|web\s+pages?|pages?|screens?|slides?|sections?|logos?|banners?|posters?|flyers?|brochures?|videos?|reels?|mockups?|wireframes?|prototypes?|email\s+templates?|dashboards?|contact\s+forms?|booking\s+forms?|forms?|icons?|illustrations?|animations?|articles?|blog\s+posts?|social\s+posts?)\b/gi;

const ACTION_VERB_PREFIX_RE =
  /^(?:(?:hi|hey|hello)\s*,?\s*)?(?:please\s+)?(?:(?:i|we|our\s+team|mujhe|hume|humein)\s+(?:would\s+like(?:\s+to)?|want(?:\s+to)?|need(?:\s+to)?|require)\s+|(?:can|could|will|would)\s+you\s+(?:please\s+)?(?:build|create|design|develop|make|produce|deliver|set\s?up|redesign|write|record)\s+|(?:build|create|design|develop|make|produce|deliver|set\s?up|need|want|require|launch|redesign|write|record)\s+)/i;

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

    if (RESPONSIBILITY_HANDOFF_CLAUSE_RE.test(t) || HINGLISH_CONTENT_HANDOFF_RE.test(t)) continue;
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
    let primaryRelStart = -1;
    let primaryRelEnd = -1;
    let forceUnclear = false;
    let reason = '';

    let noun = longestPhraseMatch(t, DELIVERABLE_NOUN_RE);
    if (noun && GENERIC_UNIT_NOUN_RE.test(noun.match)) {
      const beforeUnit = t.slice(Math.max(0, noun.index - 28), noun.index);
      if (!COUNT_OR_SCOPE_LEAD_RE.test(beforeUnit)) {
        noun = null;
      }
    }

    if (noun) {
      // Leading article/type/count words only — deliberately NEVER style adjectives
      // ("modern", "simple"…): those are vague terms, flagged separately by F15,
      // so a Confirmed label can never smuggle vague wording into the brief.
      const npStart = Math.max(0, noun.index - 34);
      const np = t.slice(npStart, noun.index)
        .match(/(?:^|\s)((?:a|an|the|ek|some|several|my|our|your|new|full[\s-]?stack|multi[\s-]?page|single[\s-]?page|online|mobile|\d+(?:\s*(?:to|or|–|—|-)\s*\d+)?(?:[\s-]?pages?)?)\s+)*$/i);
      const lead = np ? np[0].trimStart() : '';
      label = (lead + noun.match).trim().replace(/\s+/g, ' ');
      primaryRelStart = Math.max(0, noun.index - lead.length);
      primaryRelEnd = noun.index + noun.match.length;

      const isHedgedCount =
        GENERIC_UNIT_NOUN_RE.test(noun.match) && HEDGED_COUNT_REGEX.test(t);

      if (isClauseTentative || isHedgedCount) {
        const trimmed = trimClauseOffsets(hasSentConditionalPrefix && enclosingSent ? enclosingSent : cl);
        qStart = trimmed.start;
        qEnd = trimmed.end;
        forceUnclear = true;
        reason = isHedgedCount
          ? 'Approximate or range count — confirm the exact number.'
          : DEFERRED_SCOPE_REGEX.test(t)
            ? 'Deferred or later-phase wording — confirm whether this belongs in v1 scope.'
            : 'Tentative or optional wording — confirm whether this is required.';
      } else {
        qStart = cl.start + primaryRelStart;
        qEnd = cl.start + primaryRelEnd;
      }
    } else if (
      ACTION_VERBS.test(t)
      && !hasTimingOrMoneySignal(t)
      && !NEGATED_GENERIC_ACTION_RE.test(t)
    ) {
      const trimmed = trimClauseOffsets(cl);
      const trimmedText = t.slice(trimmed.start - cl.start, trimmed.end - cl.start);
      qStart = trimmed.start;
      qEnd = trimmed.end;
      label = trimmedText.replace(/\s+/g, ' ');

      if (PRONOUN_OBJECT_RE.test(trimmedText)) {
        forceUnclear = true;
        reason = 'Refers to “it/this” without naming a concrete deliverable.';
      } else if (isClauseTentative) {
        if (hasSentConditionalPrefix && enclosingSent) {
          const sentTrimmed = trimClauseOffsets(enclosingSent);
          qStart = sentTrimmed.start;
          qEnd = sentTrimmed.end;
        }
        forceUnclear = true;
        reason = 'Tentative or optional wording — confirm whether this is required.';
      } else {
        // Strip leading verb ("I need 3 custom badges" → "3 custom badges") while keeping exact offsets
        const vm = trimmedText.match(ACTION_VERB_PREFIX_RE);
        if (vm) {
          const rest = trimmedText.slice(vm[0].length);
          const trailingHinglish = rest.match(/\s+(?:chahiye|banwana\s+hai|banana\s+hai)\s*$/i);
          const cleanRest = trailingHinglish ? rest.slice(0, trailingHinglish.index) : rest;
          if (cleanRest.trim().length >= 3) {
            const innerLeadSpaces = cleanRest.length - cleanRest.trimStart().length;
            const cleanTrimmed = cleanRest.trim();
            qStart = trimmed.start + vm[0].length + innerLeadSpaces;
            qEnd = qStart + cleanTrimmed.length;
            label = cleanTrimmed.replace(/\s+/g, ' ');
          }
        }
      }
    }

    if (label) {
      if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
      const item = {
        category: 'deliverable',
        label,
        start: qStart,
        end: qEnd,
      };
      if (cl.speaker) item.speaker = cl.speaker;
      if (forceUnclear) {
        item.forceUnclear = true;
        item.reason = reason;
      }
      out.push(item);
    }

    // Secondary counted deliverables in the same clause (e.g. "5 pages" inside "a website with 5 pages")
    if (noun) {
      const secRe = new RegExp(SECONDARY_COUNTED_DELIV_RE.source, 'gi');
      let sm;
      while ((sm = secRe.exec(t)) !== null) {
        const sRel = sm.index;
        const eRel = sRel + sm[0].length;
        // Skip if overlapping with the primary deliverable span (e.g. "a 5-page website", "3 logos")
        if (sRel < primaryRelEnd && eRel > primaryRelStart) continue;

        const rawSec = sm[0].trim();
        const secStartOffset = sRel + sm[0].indexOf(rawSec);
        const secEndOffset = secStartOffset + rawSec.length;
        const secHedged = isClauseTentative || HEDGED_COUNT_REGEX.test(rawSec);

        const secItem = {
          category: 'deliverable',
          label: rawSec.replace(/\s+/g, ' '),
          start: secHedged && isClauseTentative ? qStart : cl.start + secStartOffset,
          end: secHedged && isClauseTentative ? qEnd : cl.start + secEndOffset,
        };
        if (cl.speaker) secItem.speaker = cl.speaker;
        if (secHedged) {
          secItem.forceUnclear = true;
          secItem.reason = HEDGED_COUNT_REGEX.test(rawSec)
            ? 'Approximate or range count — confirm the exact number.'
            : reason || 'Tentative or optional wording — confirm whether this is required.';
        }
        out.push(secItem);
      }
    }
  }
  return out;
}
