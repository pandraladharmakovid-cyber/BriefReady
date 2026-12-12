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

function sentenceQuoteAt(text, quote) {
  if (typeof text !== 'string' || !quote) return null;
  const offset = Math.max(0, Math.min(text.length, quote.start));
  let start = 0;
  for (let i = offset - 1; i >= 0; i--) {
    if ('.!?;\n'.includes(text[i])) {
      start = i + 1;
      break;
    }
  }
  while (start < offset && /\s/.test(text[start])) start++;

  let end = text.length;
  for (let i = Math.max(offset, quote.end); i < text.length; i++) {
    if ('.!?;\n'.includes(text[i])) {
      end = i + 1;
      break;
    }
  }
  while (end > start && /\s/.test(text[end - 1])) end--;
  if (end <= start) return null;
  return { start, end, text: text.slice(start, end) };
}

function comparableItemLabel(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/^platform\s*:\s*/i, '')
    .replace(/\b(?:a|an|the)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function itemMentionedIn(text, item) {
  const itemWords = comparableItemLabel(item.label).split(' ')
    .filter((word) => word && !/^\d+$/.test(word) && !/^(?:page|pages|screen|screens|slide|slides)$/.test(word));
  const phrase = itemWords.length ? itemWords.join(' ') : comparableItemLabel(item.label);
  if (!phrase) return false;
  const context = comparableItemLabel(text);
  return ` ${context} `.includes(` ${phrase} `);
}

function relatedRequirementQuotes(item, requirements, deliverables) {
  const itemSentence = sentenceQuoteAt(item.sourceText, item.quote);
  if (!itemSentence) return [];
  const sourceItems = deliverables.filter((candidate) =>
    candidate.sourceText === item.sourceText && candidate.sourceLabel === item.sourceLabel
  );
  const uniqueSourceItems = new Map(sourceItems.map((candidate) => [comparableItemLabel(candidate.label), candidate]));
  const result = [];
  const seen = new Set();

  for (const requirement of requirements) {
    if (comparableItemLabel(requirement.label) === comparableItemLabel(item.label)) continue;
    const context = sentenceQuoteAt(requirement.sourceText, requirement.quote);
    if (!context) continue;

    const sameSource = requirement.sourceText === item.sourceText
      && requirement.sourceLabel === item.sourceLabel;
    const sameSentence = sameSource
      && context.start === itemSentence.start && context.end === itemSentence.end;
    const sentenceItems = sameSource ? sourceItems.filter((candidate) => {
      const candidateSentence = sentenceQuoteAt(candidate.sourceText, candidate.quote);
      return candidateSentence?.start === context.start && candidateSentence?.end === context.end;
    }) : [];
    const uniqueSentenceItems = new Set(sentenceItems.map((candidate) => comparableItemLabel(candidate.label)));
    const explicitlyNamesItem = itemMentionedIn(context.text, item);
    const hasSingleDeliverableInSentence = uniqueSentenceItems.size === 1;
    const hasSingleDeliverableInSource = sameSource && uniqueSourceItems.size === 1;
    const usesSingleItemReference = hasSingleDeliverableInSource
      && /^(?:\s*(?:it|its|this|that|they|these|those)\b|\s*(?:must|should|needs?\s+to|has\s+to)\b)/i.test(context.text);
    const refersToItem = explicitlyNamesItem
      || (sameSentence && hasSingleDeliverableInSentence)
      || usesSingleItemReference;
    if (!refersToItem) continue;

    const key = `${context.start}:${context.end}`;
    if (seen.has(key) || !verifyQuote(context, requirement.sourceText)) continue;
    seen.add(key);
    result.push({
      ...context,
      sourceText: requirement.sourceText,
      sourceLabel: requirement.sourceLabel,
    });
  }
  return result;
}

function doneQuoteForItem(item, doneQuote, deliverables) {
  if (!doneQuote?.sourceText) return null;
  const context = sentenceQuoteAt(doneQuote.sourceText, doneQuote);
  if (!context) return null;
  if (itemMentionedIn(context.text, item)) return doneQuote;

  const sameSource = item.sourceText === doneQuote.sourceText
    && item.sourceLabel === doneQuote.sourceLabel;
  if (!sameSource) return null;
  if (/\b(?:all|each|every|everything|project|work|sign[ -]?off)\b/i.test(context.text)) return doneQuote;
  if (/\bpages?\b/i.test(item.label) && /\bpages?\b/i.test(context.text)) return doneQuote;

  const sourceItems = deliverables.filter((candidate) =>
    candidate.sourceText === item.sourceText && candidate.sourceLabel === item.sourceLabel
  );
  const uniqueSourceItems = new Set(sourceItems.map((candidate) => comparableItemLabel(candidate.label)));
  return uniqueSourceItems.size === 1 ? doneQuote : null;
}

function acceptanceFor(item, doneQuote, requirementQuotes = []) {
  const specificQuotes = [...(doneQuote ? [doneQuote] : []), ...requirementQuotes];
  const uniqueQuotes = specificQuotes.filter((quote, index, all) =>
    all.findIndex((other) => other.sourceText === quote.sourceText
      && other.start === quote.start && other.end === quote.end) === index
  );
  const requirementText = uniqueQuotes.map((quote) =>
    `Client-stated check: verify this item satisfies “${quote.text}”.`
  ).join(' ');

  return {
    kind: 'suggested-check',
    text: `Presence/count check: verify that the review build contains the exact named item “${item.label}”${/\b\d+\b/.test(item.label) ? ' with the stated count' : ''}. This is a draft check, not a client-approved quality threshold.${requirementText ? ` ${requirementText}` : ''}`,
    clientApprovalThreshold: doneQuote
      ? `Client-stated sign-off wording: “${doneQuote.text}”`
      : 'Visual, functional, format, and revision acceptance thresholds: To be confirmed.',
    clientQuote: doneQuote,
    clientRequirementQuotes: uniqueQuotes,
    sourceQuote: item.quote,
  };
}

/** Create the verified project milestone pack for the current analysis. */
export function buildMilestonePack(analysis) {
  if (!analysis?.ok) return { ok: false, error: 'no-analysis' };

  const deliverables = verifiedClientItems(analysis, ['deliverable']);
  const constraints = verifiedClientItems(analysis, ['constraint']);
  const features = verifiedClientItems(analysis, ['feature']);
  const platformRequirements = constraints.filter((item) => /^Platform:/i.test(item.label));
  const requirements = [...features, ...platformRequirements];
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
    acceptance: acceptanceFor(
      item,
      doneQuoteForItem(item, doneQuote, deliverables),
      relatedRequirementQuotes(item, requirements, deliverables),
    ),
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
  const removedItems = (delta.removedItems || [])
    .map((item) => ({ ...item, changeQuote: item.changeQuote || item.quote }))
    .filter((item) => verifyQuote(item.changeQuote, delta.followUpText));
  const shifts = (delta.scopeShifts || []).filter((item) => verifyQuote(item.quote, delta.followUpText));
  if (!additions.length && !removedItems.length && !shifts.length) {
    return { ok: false, error: 'no-change-detected', text: '' };
  }

  const pack = buildMilestonePack(analysis);
  const baseline = pack.deliverables.length
    ? pack.deliverables.map((item) => `- ${item.label} — client quote: “${item.quote.text}”`).join('\n')
    : '- No verified client-confirmed deliverable is available in the current baseline; confirm the baseline scope before approval.';
  const additionsText = additions.length
    ? additions.map((item) => `- ${item.label} — follow-up quote: “${item.quote.text}”`).join('\n')
    : '- None detected.';
  const removedText = removedItems.length
    ? removedItems.map((item) => `- ${item.label} — follow-up quote: “${item.changeQuote.text}”`).join('\n')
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
    'Removed',
    removedText,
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
    '[ ] Approve the proposed scope changes and the revised terms above.',
    '[ ] Decline the proposed scope changes and keep the current baseline scope.',
    'Client name: ____________________    Date: ____________________',
    'Freelancer: _____________________    Date: ____________________',
    '',
    'Draft generated from exact verified quotes. Review and complete all To be confirmed fields before sending or signing.',
  ].join('\n');

  return { ok: true, text, additions, removedItems, shifts, baselineCount: pack.deliverables.length };
}
