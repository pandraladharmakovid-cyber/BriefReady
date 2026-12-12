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

export function classifyCandidates(candidates, vagueFlags, text, seg = {}) {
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

    if (c.forceUnclear) {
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
        if (hasVague || CONDITIONAL_REGEX.test(m[0])) {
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
