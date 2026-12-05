/**
 * The BriefReady pipeline — orchestrates stages 1–6:
 *   1 normalise → 2 segment → 3 extract → 4 classify → 5 verify → 6 guardrail
 * Deterministic: the same input always produces the same output.
 * No network, no AI, no server (F38).
 */
import { normalize } from './normalize.js';
import { segment } from './segment.js';
import { extractDeliverables } from './extractors/deliverables.js';
import { extractFeatures } from './extractors/features.js';
import { extractConstraints } from './extractors/constraints.js';
import { extractDates } from './extractors/dates.js';
import { extractResponsibilities } from './extractors/responsibilities.js';
import { classifyCandidates, checkDecisions } from './classify.js';
import { verifyPoints, verifyDecisions } from './verify.js';
import { buildBrief } from './brief.js';
import { enforceGuardrail } from './guardrail.js';
import { generateQuestions } from './questions.js';
import { findVague } from '../data/vagueTerms.js';

export function analyse(raw) {
  const norm = normalize(raw);
  if (norm.isEmpty) return { ok: false, error: 'empty' };

  // Stage 2 — segment into sentences + clauses (with offsets)
  const { clauses, sentences } = segment(norm.text);
  const ctx = { text: norm.text, clauses, sentences };

  // Stage 3 — extract candidates (deliverables, features, constraints, dates, responsibilities)
  const candidates = [
    ...extractDeliverables(ctx),
    ...extractFeatures(ctx),
    ...extractConstraints(ctx),
    ...extractDates(ctx),
    ...extractResponsibilities(ctx),
  ];

  // Vague-term flags (F15/F16) feed both classification and questions
  const vagueFlags = findVague(norm.text);

  // Stage 4 — conservative classification
  let points = classifyCandidates(candidates, vagueFlags, norm.text);

  // Stage 5 — verify every citation (Improvement A)
  points = verifyPoints(points, norm.text);

  // Core-decision rubric (F17) + its own verification
  const decisions = verifyDecisions(checkDecisions(norm.text, points), norm.text);

  // Stage 6 — brief from verified Confirmed items only + guardrail (F18/F21/F22/F27)
  let brief = buildBrief(points, decisions);
  brief = enforceGuardrail(brief, points, decisions, norm.text);

  // F29 questions · F24 checklist · F19 clarity heuristic
  const questions = generateQuestions({ vagueFlags, decisions, points });
  const checklist = buildChecklist(points);
  const clarity = computeClarity(decisions);

  return {
    ok: true,
    text: norm.text,
    stats: { clauses: clauses.length, sentences: sentences.length, charCount: norm.charCount },
    points,
    vagueFlags,
    decisions,
    brief,
    questions,
    checklist,
    clarity,
    analysedAt: Date.now(),
  };
}

/** F24 — confirmed deliverables become checkable items. */
function buildChecklist(points) {
  return points
    .filter((p) => p.category === 'deliverable' && p.status === 'confirmed' && p.quote)
    .map((p, i) => ({ id: `c${i + 1}`, label: p.label, done: false, source: 'client' }));
}

/** F19 — heuristic % of core decisions confirmed (formula shown in the UI). */
function computeClarity(decisions) {
  if (!decisions.length) return 0;
  const confirmed = decisions.filter((d) => d.status === 'confirmed').length;
  return Math.round((confirmed / decisions.length) * 100);
}
