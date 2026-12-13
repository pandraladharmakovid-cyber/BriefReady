/**
 * Tier S #1 — Scope-Creep & Follow-Up Delta Detector.
 * Compares a follow-up client message against the current agreed draft brief:
 *   - newAsks: deliverables or features NOT in the current brief (with verified quotes)
 *   - removedItems: baseline deliverables/features the client explicitly removes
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

function isRemovalConstraint(point) {
  return point.category === 'constraint'
    && /\b(?:no\s+longer\s+(?:need|want|require)|(?:do\s+not|don['’]?t)\s+(?:need|want|require)|(?:nahi|nahin)\s+chahiye)\b/i.test(point.quote?.text || '');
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

  const optionalItems = [];
  const newAsks = [];
  const removedItems = [];
  const scopeShifts = [];
  const alreadyCovered = [];

  for (const p of follow.points) {
    if (!verifyQuote(p.quote, follow.text)) continue;

    if (p.optional) {
      optionalItems.push(p);
      continue;
    }
    if (p.scopeAction === 'remove') {
      if (isCoveredInBaseline(p)) {
        const changeQuote = p.scopeChangeQuote && verifyQuote(p.scopeChangeQuote, follow.text)
          ? p.scopeChangeQuote
          : p.quote;
        removedItems.push({ ...p, changeQuote });
      }
      continue;
    }
    if (isRemovalConstraint(p)) continue;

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
    optionalItems,
    newAsks,
    removedItems,
    scopeShifts,
    alreadyCovered,
    vagueFlags: follow.vagueFlags,
    contradictions: follow.contradictions || [],
    totalDeltaCount: newAsks.length + removedItems.length + scopeShifts.length,
  };
}

/**
 * Generates a polite, scope-protecting reply ready to send to the client,
 * quoting the exact unagreed additions found in their follow-up message.
 */
export function buildScopeCreepReply(delta, tone = 'chat') {
  if (!delta || !delta.ok) return '';
  const removedItems = delta.removedItems || [];
  const items = [...delta.newAsks, ...removedItems, ...delta.scopeShifts];
  const optional = (delta.optionalItems || []).map(p => '“' + p.quote.text.trim() + '”').join(', ');
  const question = optional ? 'Should we include ' + optional + ' now or leave it for later?' : '';
  if (!items.length && question) return question;
  if (!items.length && !delta.alreadyCovered?.length) return 'Could you clarify what should change in the current brief?';
  if (!items.length) {
    return tone === 'email'
      ? 'Hi [Client name],\n\nThanks for the update — everything in your message aligns with our current draft brief, so no scope changes are needed.\n\nBest regards,\n[Your name]'
      : 'Thanks for the update! Everything in this message matches our current brief — no scope changes needed.';
  }

  const lines = question ? [question] : [];
  delta.newAsks.forEach((p, idx) => {
    lines.push(`${idx + 1}. New scope item: ${p.label} (from your message: “${p.quote.text.trim()}”)`);
  });
  removedItems.forEach((p, idx) => {
    const quote = p.changeQuote || p.quote;
    lines.push(`${delta.newAsks.length + idx + 1}. Removed from agreed scope: ${p.label} (from your message: “${quote.text.trim()}”)`);
  });
  delta.scopeShifts.forEach((p, idx) => {
    lines.push(`${delta.newAsks.length + removedItems.length + idx + 1}. Timeline / constraint change: ${p.label} (from your message: “${p.quote.text.trim()}”)`);
  });

  if (tone === 'email') {
    return [
      'Subject: Quick scope check on your latest message',
      '',
      'Hi [Client name],',
      '',
      'Thanks for sending those details over. Compared with our current draft brief, your latest message proposes the following scope changes:',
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
    'Quick scope check — your latest message proposes changes to our current brief:',
    '',
    ...lines,
    '',
    'Should we revise the brief/timeline/budget to include these now, or park them for Phase 2 so v1 stays on track?',
  ].join('\n');
}
