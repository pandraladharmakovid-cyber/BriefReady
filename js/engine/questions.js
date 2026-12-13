/**
 * F29 — Prioritised client questions (High / Medium / Low).
 * Sources:
 *   0. Contradiction resolution questions (highest urgency — conflicting inputs)
 *   1. Missing / unclear core & template decisions
 *   2. Flagged vague terms (each with its specific clarifying question — F16)
 *   3. Unclear extracted points
 *
 * Includes semantic topic deduplication so the builder never copies two or
 * three nearly-identical deadline, budget, or design-reference questions.
 */

const RANK = { high: 0, medium: 1, low: 2 };

const TIMING_VAGUE = new Set([
  'asap', 'as soon as possible', 'quickly', 'soon', 'urgent', 'immediately',
  'next week', 'this week', 'next month',
]);

const BUDGET_VAGUE = new Set(['affordable', 'cheap', 'budget-friendly']);

const DESIGN_REF_VAGUE = new Set([
  'modern', 'clean', 'fresh', 'sleek', 'beautiful', 'stunning', 'professional', 'intuitive',
]);

export function generateQuestions({ vagueFlags = [], decisions = [], points = [], contradictions = [], mandatoryQuestions = [] }) {
  const out = [];
  const seenText = new Set();
  const coveredTopics = new Set();

  const add = (text, priority, meta = {}) => {
    if (!text) return;
    const key = text.toLowerCase().trim();
    if (seenText.has(key)) return;
    if (meta.topic && coveredTopics.has(meta.topic)) return;
    seenText.add(key);
    if (meta.topic) coveredTopics.add(meta.topic);
    out.push({
      id: `q${out.length + 1}`,
      text: text.trim(),
      priority,
      source: meta.source || 'generated',
      topic: meta.topic || null,
      decisionId: meta.decisionId || null,
      mandatory: Boolean(meta.mandatory),
      answered: false,
      answerQuote: null,
    });
  };

  // Studio Playbook prompts are explicitly mandatory and survive topic deduplication.
  // They are questions only: they never create or confirm a brief fact.
  for (const [index, item] of mandatoryQuestions.entries()) {
    const question = typeof item === 'string' ? item : item?.question;
    const priority = typeof item === 'object' ? item.priority : 'high';
    add(question, priority || 'high', {
      source: 'playbook',
      topic: `playbook:${index}:${String(question || '').toLowerCase()}`,
      mandatory: true,
    });
  }

  // 0. Contradictions first — if two dates, budgets, or content owners conflict, ask the conflict question instead of a generic duplicate
  for (const c of contradictions) {
    let topic = null;
    if (c.section === 'timeline') topic = 'deadline';
    else if (c.kind === 'budget-conflict') topic = 'budget';
    else if (c.kind === 'responsibility-conflict' && Array.isArray(c.domains) && c.domains.includes('content')) {
      topic = 'decision:content';
    }
    add(c.question, 'high', { source: 'contradiction', topic });
  }

  // Check if vague terms provide sharper, word-specific questions for timing/budget/design
  const specificTimingVague = vagueFlags.find((v) => TIMING_VAGUE.has(v.canonical));
  const specificBudgetVague = vagueFlags.find((v) => BUDGET_VAGUE.has(v.canonical));
  const specificDesignVague = vagueFlags.find((v) => DESIGN_REF_VAGUE.has(v.canonical));

  // 1. Decisions the request does not settle (highest value questions first)
  for (const d of decisions) {
    if (d.status !== 'missing' && d.status !== 'unclear') continue;

    if (d.id === 'deadline' && specificTimingVague && !coveredTopics.has('deadline')) {
      add(specificTimingVague.question, 'high', { topic: 'deadline', decisionId: 'deadline' });
      continue;
    }
    if (d.id === 'budget' && specificBudgetVague && !coveredTopics.has('budget')) {
      add(specificBudgetVague.question, 'high', { topic: 'budget', decisionId: 'budget' });
      continue;
    }
    if (d.id === 'design' && specificDesignVague && !coveredTopics.has('design-refs')) {
      add(specificDesignVague.question, d.priority, { topic: 'design-refs', decisionId: 'design' });
      continue;
    }

    const topicMap = { deadline: 'deadline', budget: 'budget', design: 'design-refs' };
    add(d.question, d.priority, { topic: topicMap[d.id] || `decision:${d.id}`, decisionId: d.id });
  }

  // 2. Every remaining vague term → its clarifying question from the dictionary (F16)
  for (const v of vagueFlags) {
    if (TIMING_VAGUE.has(v.canonical)) {
      add(v.question, v.priority, { topic: 'deadline', decisionId: 'deadline' });
    } else if (BUDGET_VAGUE.has(v.canonical)) {
      add(v.question, v.priority, { topic: 'budget', decisionId: 'budget' });
    } else if (DESIGN_REF_VAGUE.has(v.canonical) && v === specificDesignVague) {
      add(v.question, v.priority, { topic: 'design-refs', decisionId: 'design' });
    } else {
      add(v.question, v.priority);
    }
  }

  // 3. Unclear points → a direct confirmation question (skipping date if deadline already asked)
  for (const p of points) {
    if (p.status !== 'unclear') continue;
    if (p.optional) {
      add('Should “' + p.label + '” be included in the agreed scope or left for later?', 'high', { topic: 'optional:' + p.category + ':' + p.label.trim().toLowerCase() });
    } else if (p.category === 'date') {
      add('By exactly which date do you need this delivered?', 'high', { topic: 'deadline', decisionId: 'deadline' });
    } else {
      add(`Can you confirm what you meant by: “${p.label}”?`, p.category === 'deliverable' ? 'high' : 'medium');
    }
  }

  out.sort((a, b) => Number(b.mandatory) - Number(a.mandatory) || RANK[a.priority] - RANK[b.priority]);
  return out.slice(0, 15).map((q, idx) => ({ ...q, id: `q${idx + 1}` }));
}
