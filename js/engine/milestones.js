/**
 * Round 3 Improvement 2 — Milestone, acceptance-criteria, and change-order pack.
 * Generated facts come only from client/reply quotes that pass exact substring
 * verification. Phase names and suggested checks are explicitly labelled as
 * draft workflow scaffolding, never as client commitments.
 */
import { verifyQuote } from './verify.js';
import { OUT_OF_SCOPE_REGEX } from '../data/lexicons.js';

const FIELD_FOR_CATEGORY = {
  deliverable: 'deliverables',
  feature: 'features',
  constraint: 'constraints',
  date: 'timeline',
  responsibility: 'responsibilities',
  dod: 'dod',
};

function sourceTextFor(analysis, item) {
  if (typeof item.sourceText === 'string') return item.sourceText;
  if (!item.replyIndex) return analysis.text;
  const reply = (analysis.thread || []).find((message) =>
    message.role === 'reply' && (message.replyNumber || message.index - 1) === item.replyIndex
  );
  return reply?.text || '';
}

function sourceLabel(item) {
  if (item.source === 'reply') return item.replyLabel || 'Client reply';
  return 'Initial client request';
}

function hasBlockingConflict(analysis, category) {
  const fieldId = FIELD_FOR_CATEGORY[category];
  if (!fieldId) return false;
  const field = analysis.brief?.fields?.find((entry) => entry.id === fieldId);
  if (field?.conflictIds?.length) return true;
  return (analysis.contradictions || []).some((conflict) =>
    conflict.blocksBrief && !conflict.resolved && conflict.section === fieldId
  );
}

function verifiedClientItems(analysis, categories) {
  return (analysis.points || [])
    .filter((point) => categories.includes(point.category))
    .filter((point) => point.status === 'confirmed' && point.source !== 'user' && point.quote)
    .filter((point) => !hasBlockingConflict(analysis, point.category))
    .filter((point) => verifyQuote(point.quote, sourceTextFor(analysis, point)))
    .map((point) => ({
      id: point.id,
      category: point.category,
      label: point.label,
      quote: { ...point.quote },
      source: point.source || 'client',
      sourceLabel: sourceLabel(point),
      replyIndex: point.replyIndex || 0,
      sourceText: sourceTextFor(analysis, point),
    }));
}

function verifiedDecisionQuote(analysis, decision) {
  if (!decision?.quote) return null;
  const text = sourceTextFor(analysis, decision);
  return verifyQuote(decision.quote, text)
    ? { ...decision.quote, sourceText: text, sourceLabel: sourceLabel(decision) }
    : null;
}

function explicitOutOfScope(analysis) {
  const source = analysis.clientText || analysis.text || '';
  const re = new RegExp(OUT_OF_SCOPE_REGEX.source, 'gi');
  const found = [];
  const seen = new Set();
  let match;
  while ((match = re.exec(source)) !== null) {
    const start = match.index;
    const bodyStart = start + match[0].length;
    let end = source.length;
    for (const marker of ['.', '!', '?', ';', '\n']) {
      const index = source.indexOf(marker, bodyStart);
      if (index >= 0 && index < end) end = index;
    }
    const tail = source.slice(bodyStart, end);
    const contrast = tail.match(/\b(?:but|however|yet|except|though|although|whereas)\b/i);
    if (contrast) end = bodyStart + contrast.index;
    while (end > start && /[,;:\s]/.test(source[end - 1])) end--;
    if (end <= start) continue;

    const quote = { start, end, text: source.slice(start, end) };
    if (!verifyQuote(quote, analysis.text)) continue;
    const key = quote.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(quote);
  }
  return found.sort((a, b) => a.start - b.start);
}

function openItems(analysis) {
  return (analysis.decisions || [])
    .filter((decision) => decision.status !== 'confirmed')
    .map((decision) => ({
      label: decision.label,
      question: decision.question,
      status: decision.status,
      quote: verifiedDecisionQuote(analysis, decision),
    }));
}

function acceptanceFor(item, doneQuote) {
  return {
    kind: 'suggested-check',
    text: `Presence/count check: verify that the review build contains the exact named item “${item.label}”${/\b\d+\b/.test(item.label) ? ' with the stated count' : ''}. This is a draft check, not a client-approved quality threshold.`,
    clientApprovalThreshold: doneQuote
      ? `Client-stated sign-off wording: “${doneQuote.text}”`
      : 'Visual, functional, format, and revision acceptance thresholds: To be confirmed.',
    clientQuote: doneQuote,
    sourceQuote: item.quote,
  };
}

/** Create the verified project milestone pack for the current analysis. */
export function buildMilestonePack(analysis) {
  if (!analysis?.ok) return { ok: false, error: 'no-analysis' };

  const deliverables = verifiedClientItems(analysis, ['deliverable']);
  const constraints = verifiedClientItems(analysis, ['constraint']);
  const deadlines = verifiedClientItems(analysis, ['date']);
  const responsibilities = verifiedClientItems(analysis, ['responsibility']);
  const confirmedDonePoint = verifiedClientItems(analysis, ['dod'])[0] || null;
  const doneDecision = (analysis.decisions || []).find((decision) => decision.id === 'done' && decision.status === 'confirmed');
  const doneQuote = confirmedDonePoint?.quote
    ? { ...confirmedDonePoint.quote, sourceText: confirmedDonePoint.sourceText, sourceLabel: confirmedDonePoint.sourceLabel }
    : verifiedDecisionQuote(analysis, doneDecision);
  const targetDeadline = deadlines.length === 1 && !hasBlockingConflict(analysis, 'date')
    ? deadlines[0]
    : null;
  const criteria = deliverables.map((item) => ({
    deliverable: item,
    acceptance: acceptanceFor(item, doneQuote),
  }));

  const milestones = [
    {
      id: 'discovery',
      name: 'Discovery',
      date: 'To be confirmed',
      purpose: 'Review the verified brief and settle open decisions before production.',
      deliverables: [],
      acceptance: 'Open questions and any explicit exclusions are reviewed with the client; no start date is inferred.',
    },
    {
      id: 'review',
      name: 'Review',
      date: 'To be confirmed',
      purpose: 'Present the named deliverables for review against the draft presence/count checks.',
      deliverables: criteria,
      acceptance: 'Each named deliverable is checked individually; client quality thresholds remain To be confirmed unless quoted above.',
    },
    {
      id: 'handover',
      name: 'Handover',
      date: 'To be confirmed',
      purpose: 'Record client sign-off and hand over only the verified scope listed in this draft.',
      deliverables: criteria,
      acceptance: doneQuote
        ? `Use the verified client sign-off wording: “${doneQuote.text}”`
        : 'Final sign-off wording and handover format: To be confirmed.',
    },
  ];

  return {
    ok: true,
    disclaimer: 'Draft sign-off pack. It is not a contract. Only verified client/reply facts are included; suggested phase names and presence/count checks are scaffolding, not client commitments. No phase dates, prices, formats, or quality thresholds are invented.',
    milestones,
    deliverables,
    deliverableCriteria: criteria,
    constraints,
    deadlines,
    responsibilities,
    targetDeadline,
    doneQuote,
    outOfScope: explicitOutOfScope(analysis),
    openItems: openItems(analysis),
    hasConfirmedDeliverables: deliverables.length > 0,
  };
}

/** Render the sign-off pack as portable Markdown for copy/download/printing. */
export function renderMilestonePackMarkdown(pack) {
  if (!pack?.ok) return '';
  const lines = [
    '# Draft Milestone & Sign-off Pack',
    '',
    `> ${pack.disclaimer}`,
    '',
    '## Milestones',
  ];
  for (const milestone of pack.milestones) {
    lines.push('', `### ${milestone.name}`, `- Date: ${milestone.date}`, `- Purpose: ${milestone.purpose}`, `- Acceptance: ${milestone.acceptance}`);
    if (milestone.id === 'review' && milestone.deliverables.length) {
      lines.push('- Deliverable checks:');
      for (const { deliverable, acceptance } of milestone.deliverables) {
        lines.push(`  - ${deliverable.label} — client quote (${deliverable.sourceLabel}): “${deliverable.quote.text}”`);
        lines.push(`    - ${acceptance.text}`);
        lines.push(`    - ${acceptance.clientApprovalThreshold}`);
      }
    }
  }
  lines.push('', '## Client-stated dates (phase assignment not stated)');
  lines.push(...(pack.deadlines.length
    ? pack.deadlines.map((item) => `- ${item.label} — client quote (${item.sourceLabel}): “${item.quote.text}”`)
    : ['- No verified calendar deadline was found; project and phase dates: To be confirmed.']));
  lines.push('', '## Verified constraints');
  lines.push(...(pack.constraints.length
    ? pack.constraints.map((item) => `- ${item.label} — “${item.quote.text}” (${item.sourceLabel})`)
    : ['- To be confirmed.']));
  lines.push('', '## Explicit out-of-scope statements');
  lines.push(...(pack.outOfScope.length
    ? pack.outOfScope.map((quote) => `- “${quote.text}”`)
    : ['- No explicit client exclusion was detected; confirm this list with the client.']));
  lines.push('', '## Open decisions');
  lines.push(...(pack.openItems.length
    ? pack.openItems.map((item) => `- ${item.label}: To be confirmed. ${item.question}${item.quote ? ` Client wording: “${item.quote.text}”` : ''}`)
    : ['- No open rubric decisions were detected. Review the full original before approval.']));
  lines.push('', '## Approval', '- Client: ____________________    Date: ____________________', '- Freelancer: ________________    Date: ____________________', '');
  return lines.join('\n');
}

/** Build a one-page change-request addendum from a verified scope delta. */
export function buildChangeOrderAddendum(analysis, delta) {
  if (!analysis?.ok) return { ok: false, error: 'no-analysis', text: '' };
  if (!delta?.ok) return { ok: false, error: 'no-scope-delta', text: '' };

  const additions = (delta.newAsks || []).filter((item) => verifyQuote(item.quote, delta.followUpText));
  const shifts = (delta.scopeShifts || []).filter((item) => verifyQuote(item.quote, delta.followUpText));
  if (!additions.length && !shifts.length) return { ok: false, error: 'no-change-detected', text: '' };

  const pack = buildMilestonePack(analysis);
  const baseline = pack.deliverables.length
    ? pack.deliverables.map((item) => `- ${item.label} — client quote: “${item.quote.text}”`).join('\n')
    : '- No verified client-confirmed deliverable is available in the current baseline; confirm the baseline scope before approval.';
  const additionsText = additions.length
    ? additions.map((item) => `- ${item.label} — follow-up quote: “${item.quote.text}”`).join('\n')
    : '- None detected.';
  const shiftsText = shifts.length
    ? shifts.map((item) => `- ${item.category}: ${item.label} — follow-up quote: “${item.quote.text}”`).join('\n')
    : '- None detected.';

  const text = [
    'DRAFT CHANGE-REQUEST ADDENDUM',
    'Status: Proposed for client review — not approved or agreed.',
    '',
    'Current verified baseline scope',
    baseline,
    '',
    'New asks in the client follow-up',
    additionsText,
    '',
    'Timeline, budget, or other constraint changes',
    shiftsText,
    '',
    'Impact and revised terms',
    '- Price / fee impact: To be confirmed by the freelancer; no estimate is inferred.',
    '- Schedule / milestone impact: To be confirmed by both parties; no date is inferred.',
    '- Acceptance criteria for added work: To be confirmed before work begins.',
    '',
    'Client decision',
    '[ ] Approve the additions and the revised terms above.',
    '[ ] Decline the additions and keep the current baseline scope.',
    'Client name: ____________________    Date: ____________________',
    'Freelancer: _____________________    Date: ____________________',
    '',
    'Draft generated from exact verified quotes. Review and complete all To be confirmed fields before sending or signing.',
  ].join('\n');

  return { ok: true, text, additions, shifts, baselineCount: pack.deliverables.length };
}
