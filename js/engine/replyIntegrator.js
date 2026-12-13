/**
 * Tier S #3 — Client Reply Integrator & Multi-Message Thread Tracker.
 * Closes the full freelancer workflow loop:
 *   Initial vague request → Questions → Client's reply → Settled brief.
 *
 * Honesty & Guardrail rules:
 *   - Every upgraded decision or added point carries an exact substring quote
 *     verified against the client's reply text (`sourceText`).
 *   - Provenance is preserved (`source: 'reply'`, `replyIndex`, `replyLabel`).
 *   - Manual user edits (`edited: true` brief fields, `source: 'user'` checklist
 *     items) are NEVER overwritten.
 */
import { analyse, computeClarity } from './pipeline.js';
import { verifyQuote } from './verify.js';
import { buildBrief } from './brief.js';
import { enforceGuardrail } from './guardrail.js';

export function integrateClientReply(currentAnalysis, replyRaw) {
  if (!currentAnalysis || !currentAnalysis.ok) {
    return { ok: false, error: 'no-analysis' };
  }
  const replyRes = analyse(replyRaw, {
    templateId: currentAnalysis.templateId || 'general',
    playbook: currentAnalysis.playbook,
  });
  if (!replyRes.ok) {
    return { ok: false, error: 'empty-reply' };
  }

  const prevThread = Array.isArray(currentAnalysis.thread) && currentAnalysis.thread.length
    ? currentAnalysis.thread
    : [{ id: 'msg-1', index: 1, role: 'initial', label: 'Initial request', text: currentAnalysis.text }];

  if (prevThread.some(m => m.role === 'reply' && m.text.trim() === replyRes.text.trim())) {
    return { ok: false, error: 'duplicate-reply' };
  }
  const replyNumber = prevThread.filter((m) => m.role === 'reply').length + 1;
  const msgIndex = prevThread.length + 1;
  const replyLabel = `Client reply #${replyNumber}`;
  const replyEntry = {
    id: `msg-${msgIndex}`,
    index: msgIndex,
    replyNumber,
    role: 'reply',
    label: replyLabel,
    text: replyRes.text,
  };

  const clarityBefore = currentAnalysis.clarity;

  // 1. Merge newly extracted points (tagged with their verified reply sourceText)
  const existingKeys = new Set(
    currentAnalysis.points.map((p) => `${p.category}:${p.label.trim().toLowerCase()}`)
  );
  const mergedPoints = currentAnalysis.points.map((p) => ({ ...p }));
  let addedPointsCount = 0;
  let nextNum = mergedPoints.length;

  for (const rp of replyRes.points) {
    if (!rp.quote || !verifyQuote(rp.quote, replyRes.text)) continue;

    // Upgrade an existing unclear point if the reply states the same item clearly
    const existingUnclear = mergedPoints.find(
      (ep) => ep.status === 'unclear'
        && ep.category === rp.category
        && ep.label.trim().toLowerCase() === rp.label.trim().toLowerCase()
    );
    if (existingUnclear && rp.status === 'confirmed') {
      delete existingUnclear.optional;
      delete existingUnclear.scopeAction;
      delete existingUnclear.scopeChangeQuote;
      existingUnclear.status = 'confirmed';
      existingUnclear.reason = '';
      existingUnclear.quote = { ...rp.quote };
      existingUnclear.source = 'reply';
      existingUnclear.replyIndex = replyNumber;
      existingUnclear.replyLabel = replyLabel;
      existingUnclear.sourceText = replyRes.text;
      addedPointsCount += 1;
      continue;
    }

    const key = `${rp.category}:${rp.label.trim().toLowerCase()}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);

    nextNum += 1;
    mergedPoints.push({
      ...rp,
      id: `p${nextNum}`,
      source: 'reply',
      replyIndex: replyNumber,
      replyLabel,
      sourceText: replyRes.text,
    });
    if (rp.status === 'confirmed') addedPointsCount += 1;
  }

  // 2. Upgrade Missing / Unclear rubric decisions when the reply settles them
  const settledDecisionIds = new Set();
  const settledQuotesByDecision = new Map();

  const mergedDecisions = currentAnalysis.decisions.map((d) => {
    const rd = replyRes.decisions.find((x) => x.id === d.id);
    if (!rd) return { ...d };

    if (d.status !== 'confirmed' && rd.status === 'confirmed' && rd.quote && verifyQuote(rd.quote, replyRes.text)) {
      settledDecisionIds.add(d.id);
      settledQuotesByDecision.set(d.id, rd.quote.text);
      return {
        ...d,
        status: 'confirmed',
        reason: '',
        quote: { ...rd.quote },
        source: 'reply',
        replyIndex: replyNumber,
        replyLabel,
        sourceText: replyRes.text,
      };
    }

    if (d.status === 'missing' && rd.status === 'unclear' && rd.quote && verifyQuote(rd.quote, replyRes.text)) {
      return {
        ...d,
        status: 'unclear',
        reason: rd.reason,
        quote: { ...rd.quote },
        source: 'reply',
        replyIndex: replyNumber,
        replyLabel,
        sourceText: replyRes.text,
      };
    }

    return { ...d };
  });

  // 3. Resolve earlier contradictions when the client's reply supplies a non-contradictory confirmed answer
  const replyHasCleanDate =
    replyRes.points.some((p) => p.category === 'date' && p.status === 'confirmed')
    && !(replyRes.contradictions || []).some((c) => c.section === 'timeline');
  const replyHasCleanConstraint =
    replyRes.points.some((p) => p.category === 'constraint' && p.status === 'confirmed')
    && !(replyRes.contradictions || []).some((c) => c.section === 'constraints');
  const replyHasCleanResp =
    replyRes.points.some((p) => p.category === 'responsibility' && p.status === 'confirmed')
    && !(replyRes.contradictions || []).some((c) => c.section === 'responsibilities');

  const mergedContradictions = (currentAnalysis.contradictions || []).map((c) => {
    if (c.section === 'timeline' && replyHasCleanDate) {
      return { ...c, resolved: true, resolvedByReply: replyNumber };
    }
    if (c.section === 'constraints' && replyHasCleanConstraint) {
      return { ...c, resolved: true, resolvedByReply: replyNumber };
    }
    if (c.section === 'responsibilities' && replyHasCleanResp) {
      return { ...c, resolved: true, resolvedByReply: replyNumber };
    }
    return { ...c };
  });

  // 4. Mark answered client questions with the verified quote from the reply
  let questionsAnswered = 0;
  const mergedQuestions = currentAnalysis.questions.map((q) => {
    if (q.answered) return { ...q };

    if (q.topic?.startsWith('optional:')) {
      const confirmed = mergedPoints.find(p => p.replyIndex === replyNumber && p.status === 'confirmed'
        && q.topic === 'optional:' + p.category + ':' + p.label.trim().toLowerCase());
      if (confirmed) {
        questionsAnswered += 1;
        return { ...q, answered: true, answerQuote: confirmed.quote.text, replyLabel };
      }
    }
    if (q.decisionId && settledDecisionIds.has(q.decisionId)) {
      questionsAnswered += 1;
      return {
        ...q,
        answered: true,
        answerQuote: settledQuotesByDecision.get(q.decisionId) || null,
        replyLabel,
      };
    }
    if (q.topic === 'deadline' && (settledDecisionIds.has('deadline') || replyHasCleanDate)) {
      const datePt = replyRes.points.find((p) => p.category === 'date' && p.status === 'confirmed' && p.quote);
      questionsAnswered += 1;
      return {
        ...q,
        answered: true,
        answerQuote: settledQuotesByDecision.get('deadline') || (datePt ? datePt.quote.text : null),
        replyLabel,
      };
    }
    if (q.topic === 'budget' && settledDecisionIds.has('budget')) {
      questionsAnswered += 1;
      return {
        ...q,
        answered: true,
        answerQuote: settledQuotesByDecision.get('budget') || null,
        replyLabel,
      };
    }
    if (q.topic === 'design-refs' && settledDecisionIds.has('design')) {
      questionsAnswered += 1;
      return {
        ...q,
        answered: true,
        answerQuote: settledQuotesByDecision.get('design') || null,
        replyLabel,
      };
    }
    return { ...q };
  });

  for (const q of replyRes.questions) {
    if (!q.topic?.startsWith('optional:') || mergedQuestions.some(old => old.topic === q.topic)) continue;
    if (mergedPoints.some(p => p.optional && p.replyIndex === replyNumber
      && q.topic === 'optional:' + p.category + ':' + p.label.trim().toLowerCase())) {
      mergedQuestions.push({ ...q, id: 'reply-' + replyNumber + '-' + q.id });
    }
  }

  // 5. Rebuild brief + checklist while preserving human edits (`edited: true`)
  const freshBrief = buildBrief(mergedPoints, mergedDecisions);
  freshBrief.fields = freshBrief.fields.map((f) => {
    const prev = currentAnalysis.brief.fields.find((o) => o.id === f.id);
    if (prev && prev.edited) {
      return { ...prev };
    }
    return f;
  });
  const guardedBrief = enforceGuardrail(
    freshBrief,
    mergedPoints,
    mergedDecisions,
    currentAnalysis.text,
    mergedContradictions
  );

  // Tag brief fields whose confirmed facts came from a reply or user promotion
  const replyPointIds = new Set(
    mergedPoints.filter((p) => p.source === 'reply' && p.status === 'confirmed').map((p) => p.id)
  );
  const userPointIds = new Set(
    mergedPoints.filter((p) => p.source === 'user' && p.status === 'confirmed').map((p) => p.id)
  );
  guardedBrief.fields.forEach((f) => {
    if (f.edited) return;
    if (f.sourceIds.some((sid) => userPointIds.has(sid))) {
      f.source = 'user';
    } else if (
      f.sourceIds.some((sid) => replyPointIds.has(sid))
      || (f.id === 'dod' && mergedDecisions.find((d) => d.id === 'done')?.source === 'reply')
    ) {
      f.source = 'reply';
    }
  });

  const doneLabels = new Set(
    currentAnalysis.checklist.filter((c) => c.done).map((c) => c.label.toLowerCase())
  );
  const userChecklist = currentAnalysis.checklist.filter((c) => c.source === 'user');
  const mergedChecklist = [
    ...mergedPoints
      .filter((p) => p.category === 'deliverable' && p.status === 'confirmed' && p.quote)
      .map((p, i) => ({
        id: `c${i + 1}`,
        label: p.label,
        done: doneLabels.has(p.label.toLowerCase()),
        source: p.source || 'client',
      })),
    ...userChecklist,
  ];

  const clarityAfter = computeClarity(mergedDecisions);

  const nextAnalysis = {
    ...currentAnalysis,
    points: mergedPoints,
    decisions: mergedDecisions,
    contradictions: mergedContradictions,
    brief: guardedBrief,
    checklist: mergedChecklist,
    questions: mergedQuestions,
    clarity: clarityAfter,
    thread: [...prevThread, replyEntry],
  };

  return {
    ok: true,
    analysis: nextAnalysis,
    summary: {
      replyNumber,
      replyLabel,
      clarityBefore,
      clarityAfter,
      decisionsSettled: settledDecisionIds.size,
      questionsAnswered,
      newPointsAdded: addedPointsCount,
    },
  };
}
