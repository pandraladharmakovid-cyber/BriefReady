/**
 * Single source of truth + Phase 2 & S-Tier behaviours:
 *   F20 status filter · F26 reclassification ("Confirmed by user") ·
 *   F28 undo (last 10 states) · F33 tone preference ·
 *   Project-Type Templates · Client Reply Integrator · Scope-Creep Delta · Shared View.
 * Pure data — no DOM, no network, no storage (storage lives only in utils/storage.js).
 */
import { buildBrief } from './engine/brief.js';
import { enforceGuardrail } from './engine/guardrail.js';
import { computeClarity } from './engine/pipeline.js';
import { integrateClientReply } from './engine/replyIntegrator.js';
import { EMPTY_STUDIO_PLAYBOOK } from './data/playbooks.js';

const initial = {
  raw: '',
  templateId: 'general',
  playbook: { ...EMPTY_STUDIO_PLAYBOOK, redFlagWords: [], mandatoryQuestions: [] },
  analysis: null,    // result of pipeline.analyse()
  filter: 'all',     // F20: all | confirmed | unclear | missing
  tone: 'chat',      // F33: chat | email
  powerTab: 'proof', // S-Tier tabs: proof | scope | reply | share
  scopeDelta: null,  // latest Scope-Creep delta result
  sharedBrief: null, // decoded read-only brief when opened via #brief=...
};

let state = { ...initial };
const subscribers = [];
// Silent inline edits must update exports without replacing the focused input.
const editListeners = new Set();
export function onDraftEdit(fn) {
  editListeners.add(fn);
  return () => editListeners.delete(fn);
}
function edited() {
  editListeners.forEach(fn => fn(state));
}

/* ---------------- store ---------------- */

export function getState() {
  return state;
}

export function subscribe(fn) {
  subscribers.push(fn);
  return () => {
    const i = subscribers.indexOf(fn);
    if (i >= 0) subscribers.splice(i, 1);
  };
}

/** Patch state and notify subscribers (unless silent). */
export function set(patch, opts = {}) {
  state = { ...state, ...patch };
  if (!opts.silent) subscribers.forEach((fn) => fn(state));
}

/* ---------------- F28 · undo history (last 10 analysis states) ---------------- */

const history = [];
const HISTORY_MAX = 10;

/** Snapshot the current analysis BEFORE a mutating action. */
export function pushHistory() {
  if (!state.analysis) return;
  history.push(structuredClone(state.analysis));
  if (history.length > HISTORY_MAX) history.shift();
}

export function historyLength() {
  return history.length;
}

/** Restore the most recent snapshot. Returns false when nothing to undo. */
export function undo() {
  const snap = history.pop();
  if (!snap) return false;
  state = {
    ...state,
    analysis: snap,
    raw: snap.text,
    templateId: snap.templateId || "general",
    playbook: snap.playbook || state.playbook,
    scopeDelta: null,
  };
  subscribers.forEach((fn) => fn(state));
  return true;
}

export function resetAll() {
  pushHistory();
  set({ raw: '', analysis: null, scopeDelta: null });
}

/* ---------------- brief edits (F23) — silent, UI pushes history on focus ---------------- */

export function updateBriefField(id, value) {
  const a = state.analysis;
  if (!a) return;
  const field = a.brief.fields.find((f) => f.id === id);
  if (!field) return;
  field.value = value;
  field.source = 'user';
  field.edited = true;
  if (value && value.trim()) {
    field.status = 'confirmed';
    field.conflictIds = [];
  } else {
    field.status = 'tbc';
  }
  edited();
}

/* ---------------- checklist (F24/F25) ---------------- */

export function toggleChecklistItem(id) {
  pushHistory();
  const a = state.analysis;
  if (!a) return;
  const item = a.checklist.find((c) => c.id === id);
  if (item) item.done = !item.done;
  edited();
}

export function addChecklistItem(label) {
  if (!label.trim()) return;
  pushHistory();
  const a = state.analysis;
  if (!a) return;
  a.checklist.push({
    id: `c-user-${Date.now()}`,
    label: label.trim(),
    done: false,
    source: 'user',
  });
  edited();
}

export function removeChecklistItem(id) {
  pushHistory();
  const a = state.analysis;
  if (!a) return;
  const i = a.checklist.findIndex((c) => c.id === id);
  if (i >= 0) a.checklist.splice(i, 1);
  edited();
}

/* ---------------- questions (F30) — edit pushes history on focus ---------------- */

export function editQuestion(id, text) {
  const a = state.analysis;
  if (!a) return;
  const q = a.questions.find((x) => x.id === id);
  if (q) q.text = text;
  edited();
}

export function moveQuestion(id, dir) {
  const a = state.analysis;
  if (!a) return;
  const i = a.questions.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= a.questions.length) return;
  pushHistory();
  [a.questions[i], a.questions[j]] = [a.questions[j], a.questions[i]];
  edited();
}

export function removeQuestion(id) {
  const a = state.analysis;
  if (!a) return;
  const i = a.questions.findIndex((x) => x.id === id);
  if (i < 0) return;
  pushHistory();
  a.questions.splice(i, 1);
  edited();
}

/* ---------------- Tier S #3 · Client Reply Integration (Undoable) ---------------- */

export function applyClientReply(replyRaw) {
  if (!state.analysis) return { ok: false, error: 'no-analysis' };
  const res = integrateClientReply(state.analysis, replyRaw);
  if (!res.ok) return res;
  pushHistory();
  set({ analysis: res.analysis, scopeDelta: null });
  return res;
}

/* ---------------- F26 · status reclassification ---------------- */

export function reclassifyPoint(id, newStatus) {
  const a = state.analysis;
  if (!a) return null;
  const p = a.points.find((x) => x.id === id);
  if (!p) return null;
  if (p.status === newStatus && p.source === 'client') return p; // no-op

  pushHistory();
  if (!p.origStatus) p.origStatus = p.status;
  p.status = newStatus;
  p.source = p.status === p.origStatus ? 'client' : 'user';
  if (p.status === 'unclear' && !p.reason) p.reason = 'Reclassified by user.';
  if (p.status === 'missing') p.reason = 'Reclassified by user: treated as not settled.';
  rebuildOutputs(a);
  edited();
  return p;
}

/** Undo the user's own reclassification of one point (restores client status). */
export function revertPoint(id) {
  const a = state.analysis;
  if (!a) return null;
  const p = a.points.find((x) => x.id === id);
  if (!p || !p.origStatus) return null;
  pushHistory();
  p.status = p.origStatus;
  p.source = 'client';
  rebuildOutputs(a);
  edited();
  return p;
}

/**
 * Keep the brief, decisions, clarity, and checklist in step with a status change.
 * User-edited brief fields are NEVER overwritten (human oversight wins).
 */
function rebuildOutputs(a) {
  // Sync 'features' decision if user promoted/demoted feature points
  const featDecision = a.decisions.find((d) => d.id === 'features');
  if (featDecision && featDecision.source !== 'reply') {
    const confirmedFeature = a.points.find((p) => p.category === 'feature' && p.status === 'confirmed' && p.quote);
    if (confirmedFeature) {
      featDecision.status = 'confirmed';
      featDecision.quote = { ...confirmedFeature.quote };
      featDecision.source = confirmedFeature.source;
      featDecision.reason = '';
    } else if (featDecision.status === 'confirmed') {
      featDecision.status = 'unclear';
      featDecision.reason = 'Feature point moved out of Confirmed.';
    }
  }
  a.clarity = computeClarity(a.decisions);

  const prevFields = a.brief.fields;
  const fresh = buildBrief(a.points, a.decisions);
  fresh.fields = fresh.fields.map((f) => {
    const prev = prevFields.find((o) => o.id === f.id);
    if (prev && prev.edited) {
      return {
        ...f,
        value: prev.value,
        status: prev.status,
        source: prev.source,
        edited: true,
        sourceIds: prev.sourceIds,
        conflictIds: prev.conflictIds || [],
      };
    }
    return f;
  });
  a.brief = enforceGuardrail(fresh, a.points, a.decisions, a.text, a.contradictions || []);

  // Fields fed by a user-confirmed point are tagged as user-influenced
  const userIds = new Set(
    a.points.filter((p) => p.source === 'user' && p.status === 'confirmed').map((p) => p.id)
  );
  const replyIds = new Set(
    a.points.filter((p) => p.source === 'reply' && p.status === 'confirmed').map((p) => p.id)
  );
  a.brief.fields.forEach((f) => {
    if (f.edited) return;
    if (f.sourceIds.some((sid) => userIds.has(sid))) f.source = 'user';
    else if (f.sourceIds.some((sid) => replyIds.has(sid))) f.source = 'reply';
  });

  // Checklist: regenerate client/reply items from confirmed deliverables,
  // preserving user-added items and every done state.
  const doneLabels = new Set(a.checklist.filter((c) => c.done).map((c) => c.label.toLowerCase()));
  const userItems = a.checklist.filter((c) => c.source === 'user');
  a.checklist = [
    ...a.points
      .filter((p) => p.category === 'deliverable' && p.status === 'confirmed' && p.quote)
      .map((p, i) => ({
        id: `c${i + 1}`,
        label: p.label,
        done: doneLabels.has(p.label.toLowerCase()),
        source: p.source || 'client',
      })),
    ...userItems,
  ];
}
