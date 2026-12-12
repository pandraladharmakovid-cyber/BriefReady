/**
 * Tier S #1 — Scope-Creep & Follow-Up Delta Detector.
 * Compares a follow-up client message against the current agreed draft brief:
 *   - newAsks: deliverables or features NOT in the current brief (with verified quotes)
 *   - scopeShifts: new/changed deadlines, urgency, budgets, or restrictions (quoted)
 *   - alreadyCovered: items that match agreed scope in the current brief (quoted)
 *   - vagueFlags: vague terms introduced in the follow-up
 *
 * Pure, deterministic, zero network, zero assumptions.
 */
import { analyse } from './pipeline.js';
import { verifyQuote } from './verify.js';

function canonLabel(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/^(?:deadline|vague deadline|platform)\s*:\s*/i, '')
    .replace(/\b(?:a|an|the|my|our|your|new|some|several)\b/g, ' ')
    .replace(/[^a-z0-9₹$]+/g, ' ')
    .trim();
}

function labelsMatch(a, b) {
  const ca = canonLabel(a);
  const cb = canonLabel(b);
  if (!ca || !cb) return false;
  if (ca === cb) return true;
  if (ca.length >= 4 && cb.includes(ca)) return true;
  if (cb.length >= 4 && ca.includes(cb)) return true;
  return false;
}

export function detectScopeCreep(currentAnalysis, followUpRaw) {
  if (!currentAnalysis || !currentAnalysis.ok) {
    return { ok: false, error: 'no-baseline' };
  }
  const follow = analyse(followUpRaw, {
    templateId: currentAnalysis.templateId || 'general',
    playbook: currentAnalysis.playbook,
  });
  if (!follow.ok) return { ok: false, error: 'empty-followup' };

  const baselineConfirmed = currentAnalysis.points
    .filter((point) => point.status === 'confirmed' && point.source !== 'user' && point.quote)
    .filter((point) => verifyQuote(
      point.quote,
      typeof point.sourceText === 'string' ? point.sourceText : currentAnalysis.text
    ));
  const briefValues = currentAnalysis.brief.fields
    .filter((field) => field.status === 'confirmed' && field.value && field.source !== 'user' && !field.edited)
    .map((field) => field.value);

  const isCoveredInBaseline = (candidatePoint) => {
    if (baselineConfirmed.some((bp) => bp.category === candidatePoint.category && labelsMatch(bp.label, candidatePoint.label))) {
      return true;
    }
    if (
      (candidatePoint.category === 'deliverable' || candidatePoint.category === 'feature')
      && baselineConfirmed.some((bp) => (bp.category === 'deliverable' || bp.category === 'feature') && labelsMatch(bp.label, candidatePoint.label))
    ) {
      return true;
    }
    return briefValues.some((val) => labelsMatch(val, candidatePoint.label));
  };

  const newAsks = [];
  const scopeShifts = [];
  const alreadyCovered = [];

  for (const p of follow.points) {
    if (!verifyQuote(p.quote, follow.text)) continue;

    if (isCoveredInBaseline(p)) {
      alreadyCovered.push(p);
      continue;
    }

    if (p.category === 'deliverable' || p.category === 'feature') {
      newAsks.push(p);
    } else if (p.category === 'date' || p.category === 'constraint' || p.category === 'responsibility') {
      scopeShifts.push(p);
    }
  }

  return {
    ok: true,
    followUpText: follow.text,
    newAsks,
    scopeShifts,
    alreadyCovered,
    vagueFlags: follow.vagueFlags,
    contradictions: follow.contradictions || [],
    totalDeltaCount: newAsks.length + scopeShifts.length,
  };
}

/**
 * Generates a polite, scope-protecting reply ready to send to the client,
 * quoting the exact unagreed additions found in their follow-up message.
 */
export function buildScopeCreepReply(delta, tone = 'chat') {
  if (!delta || !delta.ok) return '';
  const items = [...delta.newAsks, ...delta.scopeShifts];
  if (!items.length) {
    return tone === 'email'
      ? 'Hi [Client name],\n\nThanks for the update — everything in your message aligns with our current draft brief, so no scope changes are needed.\n\nBest regards,\n[Your name]'
      : 'Thanks for the update! Everything in this message matches our current brief — no scope changes needed.';
  }

  const lines = [];
  delta.newAsks.forEach((p, idx) => {
    lines.push(`${idx + 1}. New scope item: ${p.label} (from your message: “${p.quote.text.trim()}”)`);
  });
  delta.scopeShifts.forEach((p, idx) => {
    lines.push(`${delta.newAsks.length + idx + 1}. Timeline / constraint change: ${p.label} (from your message: “${p.quote.text.trim()}”)`);
  });

  if (tone === 'email') {
    return [
      'Subject: Quick scope check on your latest message',
      '',
      'Hi [Client name],',
      '',
      'Thanks for sending those details over. Compared with our current draft brief, your latest message introduces the following additions or changes:',
      '',
      ...lines,
      '',
      'Before I start on these, could you confirm whether we should:',
      '(a) update the brief, timeline, and budget to include them now, or',
      '(b) keep our current v1 scope as agreed and schedule these for Phase 2?',
      '',
      'Best regards,',
      '[Your name]',
    ].join('\n');
  }

  return [
    'Quick scope check — your latest message adds a few items not in our current brief:',
    '',
    ...lines,
    '',
    'Should we revise the brief/timeline/budget to include these now, or park them for Phase 2 so v1 stays on track?',
  ].join('\n');
}
