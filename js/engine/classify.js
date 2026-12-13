/**
 * Pipeline stage 4 — Classify (conservative rules).
 * Confirmed / Unclear / Missing on every point. If a point is vague,
 * conditional, hedged, or ambiguous → Unclear. Never guesses.
 */
import {
  CONDITIONAL_REGEX,
  DEFERRED_SCOPE_REGEX,
  SENTENCE_CONDITIONAL_PREFIX_RE,
  HEDGED_COUNT_REGEX,
  OUT_OF_SCOPE_REGEX,
} from '../data/lexicons.js';
import { CORE_DECISIONS } from '../data/coreDecisions.js';

const NEGATION_BEFORE_RE =
  /\b(?:(?:(?:do\s+not|don['’]?t|does\s+not|doesn['’]?t|no\s+longer)\s+(?:(?:need|want|require)(?:\s+to\s+(?:add|include|build|make|create|use))?|add|include|build|make|create|use))|not\s+(?:(?:a|an|any|the)\s+)?|no(?=\s+(?:(?:a|an|any|the)\s+)?$)|without|excluding|exclude(?:d)?|except(?:\s+for)?|omit(?:ted)?|leave\s+out|out\s+of\s+scope|skip|(?:nahi|nahin)\s+chahiye|mat)\b/i;
const NEGATION_AFTER_RE =
  /^(?:(?:is|are|was|were|should\s+be|must\s+be)\s+)?(?:(?:is|are|was|were)n['’]t\b|not\b(?!\s+(?:just|only))|no\s+longer\b|out\s+of\s+scope\b|exclude[ds]?\b|omit(?:ted)?\b|(?:ki\s+)?(?:zarurat|zaroorat)\s+(?:nahi|nahin)\b|(?:nahi|nahin|mat)\b)/i;

function mentionPhrases(candidate) {
  const normalized = String(candidate.label || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const variants = [
    normalized.replace(/\b\d+\s+(?:pages?|screens?|slides?)\b/g, ' '),
    normalized.replace(/\b\d+\b/g, ' '),
  ];
  return [...new Set(variants.map((value) => value
    .replace(/\b(?:a|an|the|with|and|or)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()).filter(Boolean))];
}

function negatedMentionAt(text, start, end) {
  let sentenceStart = 0;
  for (let i = start - 1; i >= 0; i--) {
    if ('.!?;\n'.includes(text[i])) {
      sentenceStart = i + 1;
      break;
    }
  }
  const before = text.slice(sentenceStart, start)
    .split(/[,;:.]|\b(?:but|only|just|however)\b/i).pop();
  const after = text.slice(end).split(/[.!?;\n]/, 1)[0].replace(/^[\s,;:.]+/, '');
  return NEGATION_BEFORE_RE.test(before) || NEGATION_AFTER_RE.test(after);
}

function hasNegatedMention(candidate, text) {
  for (const phrase of mentionPhrases(candidate)) {
    const pattern = phrase.split(' ').join('\\s+');
    const matcher = new RegExp(`\\b${pattern}\\b`, 'gi');
    let match;
    while ((match = matcher.exec(text)) !== null) {
      if (negatedMentionAt(text, match.index, match.index + match[0].length)) return true;
      if (!match[0].length) matcher.lastIndex++;
    }
  }
  return false;
}

function isNegated(candidate, text, sentenceStart) {
  if (candidate.category !== 'deliverable' && candidate.category !== 'feature') return false;
  const before = text.slice(sentenceStart, candidate.start)
    .split(/[,;:.]|\b(?:but|only|just|however)\b/i).pop();
  const after = text.slice(candidate.end).replace(/^[\s,:]+/, '');
  return NEGATION_BEFORE_RE.test(before)
    || NEGATION_AFTER_RE.test(after)
    || hasNegatedMention(candidate, text);
}

function clauseQuote(text, clause) {
  if (!clause) return null;
  let start = clause.start;
  let end = clause.end;
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  while (end > start && /[.!?]+$/.test(text.slice(start, end))) end--;
  if (end <= start) return null;
  return { start, end, text: text.slice(start, end) };
}

// Index optional sections once, using client-only text and original offsets.
// Bullets and the first line after a bare heading inherit its status. An explicit
// required heading returns to normal classification.
function optionalSections(text) {
  const flags = new Uint8Array(text.length);
  let list = false;
  let bareHeading = false;
  let offset = 0;
  for (const line of text.split('\n')) {
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+/);
    if (!bullet && !bareHeading) list = false;
    bareHeading = false;
    let active = list;
    let start = bullet?.[0].length ?? 0;
    const markers = /\b(nice[ -]+to[ -]+haves?|optional(?: extras?| features?)?)\s*:|\b(?:must[ -]+haves?|required|mandatory|in scope)\s*:|[.!?;](?=\s|$)/gi;
    markers.lastIndex = start;
    for (const m of line.matchAll(markers)) {
      if (active) flags.fill(1, offset + start, offset + m.index);
      active = Boolean(m[1]);
      if (m[0].endsWith(':')) list = active;
      start = m.index + m[0].length;
    }
    if (active) flags.fill(1, offset + start, offset + line.length);
    bareHeading = active && start > 0 && !line.slice(start).trim();
    offset += line.length + 1;
  }
  return flags;
}

export function classifyCandidates(candidates, vagueFlags, text, seg = {}) {
  const optional = optionalSections(seg.text ?? text);
  const clauses = seg.clauses || [];
  const sentences = seg.sentences || [];
  const points = [];
  const seen = new Set();
  let uid = 0; // local counter — keeps ids deterministic per analysis

  const nonFallback = candidates.filter((c) => !c.isClauseFallback);

  for (const c of candidates) {
    // Drop generic verb-only feature fallbacks ("Must work on mobile") when a specific
    // constraint, date, deliverable, or responsibility already covers that clause span.
    if (c.isClauseFallback) {
      const coveredBySpecific = nonFallback.some(
        (other) => other !== c && other.start < c.end && other.end > c.start
      );
      if (coveredBySpecific) continue;
    }

    const spanText = text.slice(c.start, c.end);
    const spanVague = vagueFlags.filter((v) => v.start < c.end && v.end > c.start);
    const enclosingClause = clauses.find((cl) => c.start >= cl.start && c.end <= cl.end);
    const enclosingSent = sentences.find((s) => c.start >= s.start && c.end <= s.end);
    const clauseText = enclosingClause ? enclosingClause.text : spanText;
    const sentenceText = enclosingSent ? enclosingSent.text : clauseText;
    const vagueScope = enclosingClause || enclosingSent || { start: c.start, end: c.end };
    const exclusionMarker = OUT_OF_SCOPE_REGEX.exec(sentenceText);
    const sentenceStart = enclosingSent ? enclosingSent.start : (enclosingClause ? enclosingClause.start : c.start);
    const exclusionBodyStart = exclusionMarker
      ? exclusionMarker.index + exclusionMarker[0].length
      : -1;
    const exclusionTail = exclusionMarker ? sentenceText.slice(exclusionBodyStart) : '';
    const contrast = exclusionTail.match(/\b(?:but|however|yet|except|though|although|whereas)\b/i);
    const exclusionBodyEnd = contrast ? exclusionBodyStart + contrast.index : sentenceText.length;
    const candidateSentenceOffset = c.start - sentenceStart;
    const explicitlyExcluded = Boolean(exclusionMarker
      && candidateSentenceOffset >= exclusionBodyStart
      && candidateSentenceOffset < exclusionBodyEnd);
    if (explicitlyExcluded) continue;

    // Dedupe by label across categories (deliverables extractor runs first),
    // so "contact form" is not listed twice as both a deliverable and a feature.
    const key = c.label.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const playbookClauseFlag = vagueFlags.find((v) => v.source === 'playbook'
      && v.start < vagueScope.end && v.end > vagueScope.start);
    const sentConditionalPrefix = enclosingSent
      ? SENTENCE_CONDITIONAL_PREFIX_RE.test(enclosingSent.text)
      : false;

    let status = 'confirmed';
    let reason = '';
    const negated = isNegated(c, text, sentenceStart);

    const isOptional = optional[c.start] || /\b(?:nice[ -]+to[ -]+have|optional)\b/i.test(clauseText);
    if (isOptional) {
      status = 'unclear';
      reason = 'Listed as optional. Confirm whether this belongs in scope.';
    } else if (negated) {
      status = 'unclear';
      reason = 'The client may be excluding this. Confirm before adding it to scope.';
    } else if (c.forceUnclear) {
      status = 'unclear';
      reason = c.reason || 'Rough or tentative wording.';
    } else if (spanVague.length) {
      status = 'unclear';
      reason = spanVague[0].source === 'playbook'
        ? `Studio Playbook red flag: “${spanVague[0].term}”`
        : `Vague wording: “${spanVague[0].term}”`;
    } else if (playbookClauseFlag) {
      status = 'unclear';
      reason = `Studio Playbook red flag in this clause: “${playbookClauseFlag.term}”`;
    } else if (
      CONDITIONAL_REGEX.test(spanText)
      || CONDITIONAL_REGEX.test(clauseText)
      || DEFERRED_SCOPE_REGEX.test(clauseText)
      || sentConditionalPrefix
    ) {
      status = 'unclear';
      reason = DEFERRED_SCOPE_REGEX.test(clauseText)
        ? 'Deferred or later-phase wording — confirm whether this belongs in v1.'
        : 'Conditional or tentative wording.';
    }

    const pt = {
      id: `p${++uid}`,
      category: c.category,
      label: c.label.trim(),
      status,
      reason,
      quote: { start: c.start, end: c.end, text: text.slice(c.start, c.end) },
      source: 'client',
    };
    if (c.isMoney) pt.isMoney = true;
    if (isOptional) pt.optional = true;
    else if (negated) {
      pt.scopeAction = 'remove';
      pt.scopeChangeQuote = clauseQuote(text, enclosingClause || enclosingSent);
    }
    if (seg.chat && seg.chat.isChatLog && Array.isArray(seg.chat.turns)) {
      const turn = seg.chat.turns.find((t) => c.start >= t.lineStart && c.end <= t.end);
      const speaker = c.speaker || (turn ? turn.speaker : '');
      if (speaker) pt.speaker = speaker;
    }
    points.push(pt);
  }
  return points;
}

/**
 * F17 — check the fixed rubric of core decisions (+ optional template checks).
 * confirmed = detected with a real quote · unclear = only fuzzy/hedged wording found ·
 * missing = not mentioned at all.
 */
export function checkDecisions(text, points, extraDecisions = [], vagueFlags = []) {
  const optional = optionalSections(text);
  const confirmedFeature = points.find((p) => p.category === 'feature' && p.status === 'confirmed' && p.quote);
  const unclearFeature = points.find((p) => p.category === 'feature' && p.status === 'unclear' && p.quote);

  const contentRe = /\b(?:content|images?|photos?|pictures?|copy|text|logo|write)\b/i;
  const contentPoints = points.filter((p) => p.category === 'responsibility' && p.quote && contentRe.test(p.label));
  const confirmedContent = contentPoints.filter((p) => p.status === 'confirmed');
  const unclearContent = contentPoints.filter((p) => p.status !== 'confirmed');

  const datePoints = points.filter((p) => p.category === 'date' && p.quote);
  const confirmedDates = datePoints.filter((p) => p.status === 'confirmed');
  const unclearDates = datePoints.filter((p) => p.status !== 'confirmed');

  const moneyPoints = points.filter((p) => p.category === 'constraint' && p.isMoney && p.quote);
  const confirmedMoney = moneyPoints.filter((p) => p.status === 'confirmed');
  const unclearMoney = moneyPoints.filter((p) => p.status !== 'confirmed');

  const dodPoints = points.filter((p) => p.category === 'dod' && p.quote);
  const confirmedDod = dodPoints.filter((p) => p.status === 'confirmed');
  const unclearDod = dodPoints.filter((p) => p.status !== 'confirmed');

  const rubric = [...CORE_DECISIONS, ...extraDecisions];

  return rubric.map((d) => {
    let status = 'missing';
    let quote = null;
    let reason = 'Not mentioned in the request.';

    if (d.useFeatureResults) {
      if (confirmedFeature) {
        status = 'confirmed';
        quote = { ...confirmedFeature.quote };
        reason = '';
      } else if (unclearFeature) {
        status = 'unclear';
        quote = { ...unclearFeature.quote };
        reason = unclearFeature.reason || 'Feature wording is tentative or vague.';
      } else if (d.ambiguous && d.ambiguous.test(text)) {
        const am = d.ambiguous.exec(text);
        status = 'unclear';
        quote = { start: am.index, end: am.index + am[0].length, text: am[0] };
        reason = `Only vague wording found (“${am[0]}”) — no concrete decision.`;
      }
    } else if (d.useDateResults) {
      if (confirmedDates.length >= 1 && unclearDates.length === 0) {
        status = 'confirmed';
        quote = { ...confirmedDates[0].quote };
        reason = '';
      } else if (confirmedDates.length >= 1 && unclearDates.length >= 1) {
        status = 'unclear';
        quote = { ...confirmedDates[0].quote };
        reason = 'Conflicting timing signals — confirm a single calendar deadline.';
      } else if (unclearDates.length >= 1) {
        status = 'unclear';
        quote = { ...unclearDates[0].quote };
        reason = unclearDates[0].reason || 'Relative or unanchored timing — confirm a calendar date.';
      } else if (d.ambiguous && d.ambiguous.test(text)) {
        const am = d.ambiguous.exec(text);
        status = 'unclear';
        quote = { start: am.index, end: am.index + am[0].length, text: am[0] };
        reason = `Only vague wording found (“${am[0]}”) — no concrete calendar date.`;
      }
    } else if (d.useBudgetResults) {
      if (confirmedMoney.length >= 1 && unclearMoney.length === 0) {
        status = 'confirmed';
        quote = { ...confirmedMoney[0].quote };
        reason = '';
      } else if (unclearMoney.length >= 1) {
        status = 'unclear';
        quote = { ...unclearMoney[0].quote };
        reason = unclearMoney[0].reason || 'Approximate or undecided budget — confirm an exact figure or cap.';
      } else if (d.ambiguous && d.ambiguous.test(text)) {
        const am = d.ambiguous.exec(text);
        status = 'unclear';
        quote = { start: am.index, end: am.index + am[0].length, text: am[0] };
        reason = `Only vague wording found (“${am[0]}”) — no concrete budget figure.`;
      }
    } else if (d.useContentResults && contentPoints.length > 0) {
      if (confirmedContent.length >= 1 && unclearContent.length === 0) {
        status = 'confirmed';
        quote = { ...confirmedContent[0].quote };
        reason = '';
      } else {
        status = 'unclear';
        const ref = unclearContent[0] || confirmedContent[0];
        quote = { ...ref.quote };
        reason = ref.reason || 'Conflicting or tentative content ownership — confirm who supplies content.';
      }
    } else if (d.useDodResults && dodPoints.length > 0) {
      if (confirmedDod.length >= 1 && unclearDod.length === 0) {
        status = 'confirmed';
        quote = { ...confirmedDod[0].quote };
        reason = '';
      } else {
        status = 'unclear';
        const ref = unclearDod[0] || confirmedDod[0];
        quote = { ...ref.quote };
        reason = ref.reason || 'Definition of done contains vague or tentative wording.';
      }
    } else if (d.id === 'pages' && HEDGED_COUNT_REGEX.test(text)) {
      const hm = HEDGED_COUNT_REGEX.exec(text);
      status = 'unclear';
      quote = { start: hm.index, end: hm.index + hm[0].length, text: hm[0] };
      reason = `Approximate or range scope (“${hm[0]}”) — confirm exact page/screen count.`;
    } else {
      const m = d.detect ? d.detect.exec(text) : null;
      if (m) {
        const mStart = m.index;
        const mEnd = m.index + m[0].length;
        const hasVague = vagueFlags.some((v) => v.start < mEnd && v.end > mStart);
        if (optional[mStart] || points.some(p => p.optional && p.quote && p.quote.start < mEnd && p.quote.end > mStart) || hasVague || CONDITIONAL_REGEX.test(m[0])) {
          status = 'unclear';
          quote = { start: mStart, end: mEnd, text: m[0] };
          reason = 'Contains vague or tentative wording — confirm concrete acceptance details.';
        } else {
          status = 'confirmed';
          quote = { start: mStart, end: mEnd, text: m[0] };
          reason = '';
        }
      } else if (d.ambiguous && d.ambiguous.test(text)) {
        status = 'unclear';
        const am = d.ambiguous.exec(text);
        quote = { start: am.index, end: am.index + am[0].length, text: am[0] };
        reason = `Only vague wording found (“${am[0]}”) — no concrete decision.`;
      }
    }

    return {
      id: d.id,
      label: d.label,
      question: d.question,
      priority: d.priority,
      status,
      reason,
      quote,
      source: 'client',
      isTemplate: Boolean(d.id && d.id.startsWith('tpl-')),
    };
  });
}
