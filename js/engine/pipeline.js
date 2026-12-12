/**
 * The BriefReady pipeline — orchestrates stages 1–6 (plus stage 5.5 contradictions):
 *   1 normalise → 2 segment → 3 extract → 4 classify → 5 verify → 5.5 contradictions → 6 guardrail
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
import { detectContradictions } from './contradictions.js';
import { buildBrief } from './brief.js';
import { enforceGuardrail } from './guardrail.js';
import { generateQuestions } from './questions.js';
import { findVague } from '../data/vagueTerms.js';
import { getTemplateById } from '../data/templates.js';
import { normalizeStudioPlaybook } from '../data/playbooks.js';

export function analyse(raw, opts = {}) {
  const norm = normalize(raw);
  if (norm.isEmpty) return { ok: false, error: 'empty' };

  const template = getTemplateById(opts.templateId || 'general');
  const playbook = normalizeStudioPlaybook(opts.playbook);

  // Stage 2 — segment into sentences + clauses + optional speaker-split chat turns (with exact offsets)
  const { clauses, sentences, chat } = segment(norm.text);
  const analysisText = chat && chat.isChatLog ? chat.clientText : norm.text;
  const ctx = { text: analysisText, rawText: norm.text, clauses, sentences, chat };

  // Stage 3 — extract candidates (deliverables, features, constraints, dates, responsibilities)
  const candidates = [
    ...extractDeliverables(ctx),
    ...extractFeatures(ctx),
    ...extractConstraints(ctx),
    ...extractDates(ctx),
    ...extractResponsibilities(ctx),
  ];

  // Vague-term flags (F15/F16) feed both classification and questions (scoped to client turns in chat logs)
  const vagueFlags = findVague(analysisText, playbook.redFlagWords);

  // Stage 4 — conservative classification (inspects both quote span and enclosing clause/sentence)
  let points = classifyCandidates(candidates, vagueFlags, norm.text, ctx);

  // Stage 5 — verify every citation against the exact original text (Improvement A)
  points = verifyPoints(points, norm.text);

  // Stage 5.5 — Contradiction & conflict radar (verified dual citations)
  const contradictions = detectContradictions(points, vagueFlags, analysisText);
  for (const c of contradictions) {
    if ((c.kind === 'responsibility-conflict' || c.kind === 'budget-conflict') && Array.isArray(c.pointIds)) {
      for (const pid of c.pointIds) {
        const pt = points.find((p) => p.id === pid);
        if (pt && pt.status === 'confirmed') {
          pt.status = 'unclear';
          pt.reason = `${c.title} — confirm a single agreed value.`;
        }
      }
    }
  }

  // Core-decision rubric (F17) + optional template checks + verification
  const decisions = verifyDecisions(
    checkDecisions(analysisText, points, template.decisions, vagueFlags),
    norm.text
  );

  // Stage 6 — brief from verified Confirmed items only + guardrail (F18/F21/F22/F27)
  let brief = buildBrief(points, decisions);
  brief = enforceGuardrail(brief, points, decisions, norm.text, contradictions);

  // F29 questions · F24 checklist · F19 clarity heuristic
  const questions = generateQuestions({
    vagueFlags,
    decisions,
    points,
    contradictions,
    mandatoryQuestions: playbook.mandatoryQuestions,
  });
  const checklist = buildChecklist(points);
  const clarity = computeClarity(decisions);

  return {
    ok: true,
    text: norm.text,
    clientText: analysisText,
    templateId: template.id,
    playbook,
    stats: { clauses: clauses.length, sentences: sentences.length, charCount: norm.charCount },
    chat: {
      isChatLog: Boolean(chat && chat.isChatLog),
      isEmail: Boolean(chat && chat.isEmail),
      format: chat ? chat.format : 'plain',
      speakers: chat ? chat.speakers : [],
      clientTurnCount: chat ? chat.clientTurnCount : 0,
      builderTurnCount: chat ? chat.builderTurnCount : 0,
      unassignedTurnCount: chat ? chat.unassignedTurnCount : 0,
      excludedTurnCount: chat ? chat.excludedTurnCount : 0,
      emailHeaderCount: chat ? chat.emailHeaderCount : 0,
      emailHeaderLineCount: chat ? chat.emailHeaderLineCount : 0,
      quotedLineCount: chat ? chat.quotedLineCount : 0,
      signatureLineCount: chat ? chat.signatureLineCount : 0,
      strippedLineCount: chat ? chat.strippedLineCount : 0,
      hasAmbiguousSpeakers: Boolean(chat && chat.hasAmbiguousSpeakers),
      turns: chat ? chat.turns : [],
    },
    points,
    vagueFlags,
    decisions,
    contradictions,
    brief,
    questions,
    checklist,
    clarity,
    thread: [
      {
        id: 'msg-1',
        index: 1,
        role: 'initial',
        label: 'Initial request',
        text: norm.text,
      },
    ],
    analysedAt: Date.now(),
  };
}

/** F24 — confirmed deliverables become checkable items. */
export function buildChecklist(points) {
  return points
    .filter((p) => p.category === 'deliverable' && p.status === 'confirmed' && p.quote)
    .map((p, i) => ({ id: `c${i + 1}`, label: p.label, done: false, source: p.source || 'client' }));
}

/** F19 — heuristic % of rubric decisions confirmed (formula shown in the UI). */
export function computeClarity(decisions) {
  if (!decisions.length) return 0;
  const confirmed = decisions.filter((d) => d.status === 'confirmed').length;
  return Math.round((confirmed / decisions.length) * 100);
}
