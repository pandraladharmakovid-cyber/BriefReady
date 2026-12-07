/**
 * Pipeline stage 5.5 — Contradiction & Conflict Radar (Round 3 Module #1).
 * Compares extracted points and vague flags to detect self-contradictions:
 *   1. Explicit date paired with a conflicting relative/urgency window ("due 15 March ... needed next week")
 *   2. Two competing explicit delivery dates with no milestone distinction ("draft" vs "launch", "start" vs "finish")
 *   3. Direct platform/constraint negation ("Hosting on WordPress ... no WordPress")
 *   4. Heavy multi-module / app / store scope vs. micro-budget cap
 *   5. "Simple / easy" framing vs. complex benchmark ("like Amazon") or heavy scope
 *
 * Every contradiction carries TWO verified quotes into the source text.
 * Hard conflicts (`blocksBrief: true`) prevent the guardrail from treating a
 * contradicted timeline or constraint as a settled fact.
 */
import { verifyQuote } from './verify.js';
import { PLATFORM_WORDS } from '../data/lexicons.js';

const MILESTONE_RE =
  /\b(?:start|starting|begin|kick[\s-]?off|first\s+draft|draft|phase\s*\d+|milestone|beta|preview|finish|full\s+launch|final\s+launch|launch|hand[\s-]?off)\b/i;

const COMPLEX_SCOPE_RE =
  /\b(?:mobile\s+app|online\s+store|e-?commerce\s+store|shopify\s+store|booking\s+system|admin\s+panel|dashboard|payment\s+gateway|checkout)\b/i;

const GIANT_BENCHMARK_RE =
  /\b(?:like|same\s+as|similar\s+to|clone\s+of)\s+(?:amazon|uber|airbnb|netflix|spotify|instagram|whatsapp|flipkart|zomato|swiggy|stripe)\b/i;

function contextAround(text, start, end, pad = 28) {
  return text.slice(Math.max(0, start - pad), Math.min(text.length, end + pad));
}

function parseDollarCap(text) {
  const m = text.match(/(?:budget|under|within|below|max(?:imum)?|around|is)\s*[:\-]?\s*\$\s?(\d[\d,]*)|^\$\s?(\d[\d,]*)$/i)
    || text.match(/\$\s?(\d[\d,]*)/);
  if (!m) return null;
  const raw = (m[1] || m[2] || '').replace(/,/g, '');
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const SUB_ITEM_BUDGET_RE =
  /\b(?:deposit|upfront|advance|retainer|per\s+(?:hour|hr|page|screen|month|week|article|word)|\/\s*(?:hr|hour|mo|month|wk)|monthly|hosting\s+(?:cost|fee|budget)|domain\s+(?:cost|fee)|phase\s*[123])\b/i;

function normalizeMoneyNumbers(str) {
  const nums = (str.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, ''));
  return nums.join('|');
}

function classifyRespParty(text) {
  if (/\b(?:by\s+us|by\s+me|by\s+our\s+team|by\s+the\s+client)\b/i.test(text)) return 'client';
  if (/\b(?:by\s+you|by\s+your\s+team|by\s+the\s+(?:agency|developer|designer|writer))\b/i.test(text)) return 'builder';
  if (/^\s*(?:(?:or|and|either)\s+)?(?:(?:maybe|perhaps|possibly)\s+)?(?:i|we|us|me|our\s+team|client|customer)\b/i.test(text)) {
    return 'client';
  }
  if (/^\s*(?:(?:or|and|either)\s+)?(?:(?:maybe|perhaps|possibly)\s+)?(?:you|your\s+team|designer|developer|agency|writer)\b/i.test(text)) {
    return 'builder';
  }
  return null;
}

function classifyRespDomains(text, prevDomains) {
  if (/\b(?:approve|approved|sign[\s-]?off|review)\b/i.test(text) && !/\b(?:provide|supply|write|create|source|host|buy)\b/i.test(text)) {
    return ['approval'];
  }
  const domains = new Set();
  if (/\b(?:content|copy|text|articles?|blog\s+posts?)\b/i.test(text) || /\bwrite\b/i.test(text)) {
    domains.add('content');
  }
  if (/\b(?:images?|photos?|pictures?|videos?|media|product\s+photos?)\b/i.test(text)) {
    domains.add('media');
  }
  if (/\b(?:logo|brand(?:\s+kit|\s+assets)?|colours?|typography)\b/i.test(text)) {
    domains.add('brand');
  }
  if (/\b(?:hosting|domain(?:\s+name)?|server|dns|ssl)\b/i.test(text) || /\bhost\b/i.test(text)) {
    domains.add('infra');
  }
  if (domains.size === 0 && /\b(?:it|them|that|those)\b/i.test(text) && prevDomains?.length) {
    for (const d of prevDomains) {
      if (d !== 'approval') domains.add(d);
    }
  }
  return [...domains];
}

export function detectContradictions(points, vagueFlags, text) {
  const conflicts = [];
  let cid = 0;

  const push = ({ kind, section, severity, blocksBrief, title, explanation, quoteA, quoteB, question, pointIds, domains }) => {
    if (!verifyQuote(quoteA, text) || !verifyQuote(quoteB, text)) return;
    if (quoteA.start === quoteB.start && quoteA.end === quoteB.end) return;
    const item = {
      id: `conf${++cid}`,
      kind,
      section,
      severity, // 'high' | 'medium'
      blocksBrief: Boolean(blocksBrief),
      title,
      explanation,
      quoteA,
      quoteB,
      question,
    };
    if (pointIds) item.pointIds = pointIds;
    if (domains) item.domains = domains;
    conflicts.push(item);
  };

  // 1. Date conflicts
  const datePoints = points.filter((p) => p.category === 'date' && p.quote);
  const confirmedDates = datePoints.filter((p) => p.status === 'confirmed');
  const unclearDates = datePoints.filter((p) => p.status !== 'confirmed');

  if (confirmedDates.length >= 1 && unclearDates.length >= 1) {
    const a = confirmedDates[0];
    const b = unclearDates[0];
    push({
      kind: 'timeline-mixed',
      section: 'timeline',
      severity: 'high',
      blocksBrief: true,
      title: 'Conflicting timeline signals',
      explanation: `The request names a specific date (“${a.quote.text}”) and also a conflicting unanchored timing phrase (“${b.quote.text}”).`,
      quoteA: a.quote,
      quoteB: b.quote,
      question: `You mentioned both “${a.quote.text}” and “${b.quote.text}” — which single date is the real delivery deadline?`,
    });
  } else if (confirmedDates.length >= 2) {
    const a = confirmedDates[0];
    const b = confirmedDates[1];
    const ctxA = contextAround(text, a.quote.start, a.quote.end);
    const ctxB = contextAround(text, b.quote.start, b.quote.end);
    const bothMilestones = MILESTONE_RE.test(ctxA) && MILESTONE_RE.test(ctxB);
    if (!bothMilestones && a.quote.text.toLowerCase() !== b.quote.text.toLowerCase()) {
      push({
        kind: 'timeline-double',
        section: 'timeline',
        severity: 'high',
        blocksBrief: true,
        title: 'Two different deadlines stated',
        explanation: `Two dates appear without clear milestone labels (“${a.quote.text}” vs “${b.quote.text}”).`,
        quoteA: a.quote,
        quoteB: b.quote,
        question: `Two dates are mentioned (“${a.quote.text}” and “${b.quote.text}”) — are these separate milestones, or which one is the final deadline?`,
      });
    }
  }

  // 2. Direct platform / restriction contradiction ("WordPress" + "no WordPress", "mobile only" + "desktop")
  for (const word of PLATFORM_WORDS) {
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const negRe = new RegExp(`\\b(?:no|not|without|avoid|never)\\s+${esc}(?:\\s+\\w+)?\\b`, 'i');
    const negM = negRe.exec(text);
    if (!negM) continue;

    const posRe = new RegExp(`\\b${esc}\\b`, 'gi');
    let posM;
    while ((posM = posRe.exec(text)) !== null) {
      const pStart = posM.index;
      const pEnd = pStart + posM[0].length;
      const overlapsNeg = pStart < negM.index + negM[0].length && pEnd > negM.index;
      if (!overlapsNeg) {
        push({
          kind: 'constraint-conflict',
          section: 'constraints',
          severity: 'high',
          blocksBrief: true,
          title: `Contradictory ${word} requirement`,
          explanation: `The message both includes “${posM[0]}” and restricts it (“${negM[0]}”).`,
          quoteA: { start: pStart, end: pEnd, text: text.slice(pStart, pEnd) },
          quoteB: { start: negM.index, end: negM.index + negM[0].length, text: negM[0] },
          question: `You mentioned both “${posM[0]}” and “${negM[0]}” — should ${word} be used, or strictly avoided?`,
        });
        break;
      }
    }
  }

  const mobOnly = /\bmobile\s+only\b/i.exec(text);
  const deskMention = /\bdesktop\b/i.exec(text);
  if (mobOnly && deskMention) {
    push({
      kind: 'device-conflict',
      section: 'constraints',
      severity: 'high',
      blocksBrief: true,
      title: 'Conflicting device target (mobile-only vs desktop)',
      explanation: 'Both “mobile only” and “desktop” appear in the request.',
      quoteA: { start: mobOnly.index, end: mobOnly.index + mobOnly[0].length, text: mobOnly[0] },
      quoteB: { start: deskMention.index, end: deskMention.index + deskMention[0].length, text: deskMention[0] },
      question: 'Should this work strictly on mobile only, or on desktop screens as well?',
    });
  }

  // 3. Scope vs micro-budget clash (advisory warning — highlights commercial mismatch without erasing stated budget)
  const budgetPoint = points.find((p) => p.category === 'constraint' && p.quote && /\$\s?\d/.test(p.quote.text));
  if (budgetPoint) {
    const cap = parseDollarCap(budgetPoint.quote.text);
    const complexDeliverable = points.find((p) => (p.category === 'deliverable' || p.category === 'feature') && p.quote && COMPLEX_SCOPE_RE.test(p.label));
    const scopeItems = points.filter((p) => (p.category === 'deliverable' || p.category === 'feature') && p.quote);
    if (cap !== null && cap > 0 && cap <= 300 && (complexDeliverable || scopeItems.length >= 3)) {
      const target = complexDeliverable || scopeItems[0];
      if (target && target.quote) {
        push({
          kind: 'scope-vs-budget',
          section: 'constraints',
          severity: 'medium',
          blocksBrief: false,
          title: 'Scope vs. budget tension',
          explanation: `Complex scope (“${target.quote.text}”) is paired with a tight budget figure (“${budgetPoint.quote.text}”).`,
          quoteA: target.quote,
          quoteB: budgetPoint.quote,
          question: `Given the ${budgetPoint.quote.text} budget, should we reduce the initial scope around “${target.label}” to a lean MVP?`,
        });
      }
    }
  }

  // 4. "Simple" vs giant benchmark ("simple ... like Amazon") or heavy multi-part scope
  const simpleFlag = vagueFlags.find((v) => v.canonical === 'simple' || v.canonical === 'easy');
  if (simpleFlag) {
    const bench = GIANT_BENCHMARK_RE.exec(text);
    const scopeCount = points.filter((p) => p.category === 'deliverable' || p.category === 'feature').length;
    if (bench) {
      push({
        kind: 'simple-vs-benchmark',
        section: 'deliverables',
        severity: 'medium',
        blocksBrief: false,
        title: '“Simple” paired with enterprise benchmark',
        explanation: `The request asks for something “${simpleFlag.quote}” while comparing it to “${bench[0]}”.`,
        quoteA: { start: simpleFlag.start, end: simpleFlag.end, text: simpleFlag.quote },
        quoteB: { start: bench.index, end: bench.index + bench[0].length, text: bench[0] },
        question: `You described this as “${simpleFlag.quote}” and also “${bench[0]}” — which single core workflow from ${bench[0]} is needed in v1?`,
      });
    } else if (scopeCount >= 3) {
      const heavy = points.find((p) => (p.category === 'deliverable' || p.category === 'feature') && p.quote && COMPLEX_SCOPE_RE.test(p.label));
      if (heavy) {
        push({
          kind: 'simple-vs-scope',
          section: 'deliverables',
          severity: 'medium',
          blocksBrief: false,
          title: '“Simple” wording vs. multi-system scope',
          explanation: `The request calls the project “${simpleFlag.quote}” while asking for multiple systems including “${heavy.quote.text}”.`,
          quoteA: { start: simpleFlag.start, end: simpleFlag.end, text: simpleFlag.quote },
          quoteB: heavy.quote,
          question: `To keep v1 genuinely “${simpleFlag.quote}”, which deliverable is the top priority if they cannot all ship together?`,
        });
      }
    }
  }

  // 5. Conflicting or undecided responsibility ownership ("I will provide the content, or maybe you can write it")
  const respPoints = points.filter((p) => p.category === 'responsibility' && p.quote);
  const annotatedResp = [];
  let prevDomains = [];
  for (const p of respPoints) {
    const party = classifyRespParty(p.quote.text);
    const domains = classifyRespDomains(p.quote.text, prevDomains);
    if (domains.length) prevDomains = domains;
    if (party && domains.length) {
      annotatedResp.push({ point: p, party, domains });
    }
  }

  let foundRespConflict = false;
  for (let i = 0; i < annotatedResp.length && !foundRespConflict; i += 1) {
    for (let j = i + 1; j < annotatedResp.length; j += 1) {
      const a = annotatedResp[i];
      const b = annotatedResp[j];
      if (a.party === b.party) continue;
      const shared = a.domains.filter((d) => d !== 'approval' && b.domains.includes(d));
      if (shared.length > 0) {
        const domainName = shared[0] === 'infra' ? 'hosting/domain' : shared[0];
        push({
          kind: 'responsibility-conflict',
          section: 'responsibilities',
          severity: 'high',
          blocksBrief: true,
          pointIds: [a.point.id, b.point.id],
          domains: shared,
          title: `Conflicting ${domainName} ownership`,
          explanation: `Both parties are mentioned as owning ${domainName} (“${a.point.quote.text}” vs “${b.point.quote.text}”).`,
          quoteA: a.point.quote,
          quoteB: b.point.quote,
          question: `Both “${a.point.quote.text}” and “${b.point.quote.text}” appear in the notes — who will strictly own providing the ${domainName}?`,
        });
        foundRespConflict = true;
        break;
      }
    }
  }

  // 6. Competing or contradictory budget figures ("Budget is $500. Maybe up to $700")
  const moneyPoints = points.filter((p) => p.category === 'constraint' && p.isMoney && p.quote);
  if (moneyPoints.length >= 2) {
    const a = moneyPoints[0];
    const b = moneyPoints[1];
    const ctxA = contextAround(text, a.quote.start, a.quote.end, 24);
    const ctxB = contextAround(text, b.quote.start, b.quote.end, 24);
    const subItemPair = SUB_ITEM_BUDGET_RE.test(ctxA) || SUB_ITEM_BUDGET_RE.test(ctxB);
    const sigA = normalizeMoneyNumbers(a.quote.text);
    const sigB = normalizeMoneyNumbers(b.quote.text);
    if (!subItemPair && sigA && sigB && sigA !== sigB) {
      push({
        kind: 'budget-conflict',
        section: 'constraints',
        severity: 'high',
        blocksBrief: true,
        pointIds: moneyPoints.map((p) => p.id),
        title: 'Conflicting budget figures stated',
        explanation: `Two different budget figures appear (“${a.quote.text}” vs “${b.quote.text}”).`,
        quoteA: a.quote,
        quoteB: b.quote,
        question: `You mentioned both “${a.quote.text}” and “${b.quote.text}” — what is the single confirmed budget or maximum cap?`,
      });
    }
  }

  return conflicts;
}
