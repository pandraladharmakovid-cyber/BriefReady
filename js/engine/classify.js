/**
 * Pipeline stage 4 — Classify (conservative rules).
 * Confirmed / Unclear / Missing on every point. If a point is vague,
 * conditional, hedged, or ambiguous → Unclear. Never guesses.
 */
import { CONDITIONAL_REGEX } from '../data/lexicons.js';
import { CORE_DECISIONS } from '../data/coreDecisions.js';

export function classifyCandidates(candidates, vagueFlags, text) {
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

    // Dedupe by label across categories (deliverables extractor runs first),
    // so "contact form" is not listed twice as both a deliverable and a feature.
    const key = c.label.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const spanText = text.slice(c.start, c.end);
    const spanVague = vagueFlags.filter((v) => v.start < c.end && v.end > c.start);

    let status = 'confirmed';
    let reason = '';

    if (c.forceUnclear) {
      status = 'unclear';
      reason = c.reason || 'Rough or tentative wording.';
    } else if (spanVague.length) {
      status = 'unclear';
      reason = `Vague wording: “${spanVague[0].term}”`;
    } else if (CONDITIONAL_REGEX.test(spanText)) {
      status = 'unclear';
      reason = 'Conditional or tentative wording.';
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
    points.push(pt);
  }
  return points;
}

/**
 * F17 — check the fixed rubric of core decisions (+ optional template checks).
 * confirmed = detected with a real quote · unclear = only fuzzy/hedged wording found ·
 * missing = not mentioned at all.
 */
export function checkDecisions(text, points, extraDecisions = []) {
  const confirmedFeature = points.find((p) => p.category === 'feature' && p.status === 'confirmed' && p.quote);
  const unclearFeature = points.find((p) => p.category === 'feature' && p.status === 'unclear' && p.quote);

  const datePoints = points.filter((p) => p.category === 'date' && p.quote);
  const confirmedDates = datePoints.filter((p) => p.status === 'confirmed');
  const unclearDates = datePoints.filter((p) => p.status !== 'confirmed');

  const moneyPoints = points.filter((p) => p.category === 'constraint' && p.isMoney && p.quote);
  const confirmedMoney = moneyPoints.filter((p) => p.status === 'confirmed');
  const unclearMoney = moneyPoints.filter((p) => p.status !== 'confirmed');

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
    } else {
      const m = d.detect ? d.detect.exec(text) : null;
      if (m) {
        status = 'confirmed';
        quote = { start: m.index, end: m.index + m[0].length, text: m[0] };
        reason = '';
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
