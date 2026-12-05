/**
 * F26 + F28 — Reclassification and undo behaviour (Improvement C).
 * User changes stay distinct from client-confirmed content, rebuilds keep the
 * guardrail honest, user-edited brief fields are never overwritten, and undo
 * restores the previous analysis (capped at 10 snapshots).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../js/engine/pipeline.js';
import {
  getState, set, reclassifyPoint, revertPoint, undo, pushHistory, historyLength,
  updateBriefField, addChecklistItem,
} from '../js/state.js';

const TEXT =
  'Hey, can you build a modern website for my business quickly? Make it clean and user-friendly. We can talk budget later. ASAP please.';

function fresh() {
  const r = analyse(TEXT);
  set({ raw: TEXT, analysis: r }, { silent: true });
  return r;
}

test('demoting the only confirmed deliverable forces the brief field back to To be confirmed', () => {
  fresh();
  const before = getState().analysis.brief.fields.find((f) => f.id === 'deliverables');
  assert.equal(before.status, 'confirmed');
  assert.ok(before.value.includes('website'));

  const p = getState().analysis.points.find((x) => x.label === 'website' && x.status === 'confirmed');
  assert.ok(p, 'confirmed website point exists');

  reclassifyPoint(p.id, 'unclear');
  const after = getState().analysis.brief.fields.find((f) => f.id === 'deliverables');
  assert.equal(after.status, 'tbc');
  assert.equal(after.value, null, 'no guessed value may remain');
});

test('promoting an unclear point enters the brief, tagged as user-confirmed', () => {
  fresh();
  const p = getState().analysis.points.find((x) => x.label === 'Make it clean');
  assert.ok(p, 'unclear point exists');
  assert.equal(p.status, 'unclear');

  reclassifyPoint(p.id, 'confirmed');
  const done = getState().analysis.points.find((x) => x.id === p.id);
  assert.equal(done.status, 'confirmed');
  assert.equal(done.source, 'user', 'kept distinct from client-confirmed');

  const field = getState().analysis.brief.fields.find((f) => f.id === 'deliverables');
  assert.ok(field.value && field.value.includes('Make it clean'), 'user-confirmed content reaches the brief');
  assert.equal(field.source, 'user', 'brief field shows user influence');
});

test('user-edited brief fields survive a reclassification rebuild', () => {
  fresh();
  updateBriefField('constraints', 'Fixed budget of $300 — agreed verbally');
  const p = getState().analysis.points.find((x) => x.status === 'confirmed');
  reclassifyPoint(p.id, 'unclear');

  const f = getState().analysis.brief.fields.find((x) => x.id === 'constraints');
  assert.equal(f.value, 'Fixed budget of $300 — agreed verbally', 'human oversight wins over rebuilds');
  assert.equal(f.edited, true);
});

test('revertPoint restores the original client classification', () => {
  fresh();
  const p = getState().analysis.points.find((x) => x.status === 'confirmed');
  const orig = p.status;
  reclassifyPoint(p.id, 'unclear');
  assert.equal(getState().analysis.points.find((x) => x.id === p.id).status, 'unclear');

  revertPoint(p.id);
  const back = getState().analysis.points.find((x) => x.id === p.id);
  assert.equal(back.status, orig);
  assert.equal(back.source, 'client');
});

test('undo restores the analysis from before the last change', () => {
  fresh();
  const p = getState().analysis.points.find((x) => x.status === 'confirmed');
  reclassifyPoint(p.id, 'unclear');
  assert.equal(getState().analysis.points.find((x) => x.id === p.id).status, 'unclear');

  const ok = undo();
  assert.equal(ok, true);
  assert.equal(getState().analysis.points.find((x) => x.id === p.id).status, 'confirmed');
});

test('history is capped at 10 snapshots', () => {
  fresh();
  for (let i = 0; i < 15; i++) {
    addChecklistItem(`Item ${i}`);
    assert.ok(historyLength() <= 10, `history ${historyLength()} exceeds cap`);
  }
  assert.equal(historyLength(), 10);
});

test('undo returns false when history is empty', () => {
  set({ raw: '', analysis: null }, { silent: true });
  // drain
  while (undo()) { /* empty */ }
  assert.equal(undo(), false);
});
