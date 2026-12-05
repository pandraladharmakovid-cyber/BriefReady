/**
 * Pipeline stage 4 — Classify (conservative rules).
 * Confirmed / Unclear / Missing on every point. If a point is vague,
 * conditional or ambiguous → Unclear. Never guesses.
 */
import { CONDITIONAL_REGEX } from '../data/lexicons.js';
import { CORE_DECISIONS } from '../data/coreDecisions.js';

export function classifyCandidates(candidates, vagueFlags, text) {
  const points = [];
  const seen = new Set();
  let uid = 0; // local counter — keeps ids deterministic per analysis

  for (const c of candidates) {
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

    points.push({
      id: `p${++uid}`,
      category: c.category,
      label: c.label.trim(),
      status,
      reason,
      quote: { start: c.start, end: c.end, text: text.slice(c.start, c.end) },
      source: 'client',
    });
  }
  return points;
}

/**
 * F17 — check the fixed rubric of core decisions (+ optional template checks).
 * confirmed = detected with a real quote · unclear = only fuzzy wording found ·
 * missing = not mentioned at all.
 */
export function checkDecisions(text, points, extraDecisions = []) {
  const featurePoint = points.find((p) => p.category === 'feature' && p.status === 'confirmed');
  const rubric = [...CORE_DECISIONS, ...extraDecisions];

  return rubric.map((d) => {
    let status = 'missing';
    let quote = null;
    let reason = 'Not mentioned in the request.';

    if (d.useFeatureResults && featurePoint) {
      status = 'confirmed';
      quote = { ...featurePoint.quote };
      reason = '';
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
