/**
 * Extractor behaviour on the sample set (F7–F11, F15, F17).
 * Spot-checks per sample + deterministic repeat-run guarantee.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../js/engine/pipeline.js';

const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures/requests.json', import.meta.url), 'utf8')
).requests;
const byId = Object.fromEntries(fixtures.map((f) => [f.id, f.text]));

const hasPoint = (r, pred) => r.points.some(pred);

test('detailed-site: deliverable, date, budget, responsibility all found', () => {
  const r = analyse(byId['detailed-site']);
  assert.ok(hasPoint(r, (p) => p.category === 'deliverable' && /website/i.test(p.label)), 'website deliverable');
  assert.ok(hasPoint(r, (p) => p.category === 'date' && /15 January 2027/i.test(p.label)), 'explicit deadline');
  assert.ok(hasPoint(r, (p) => p.category === 'constraint' && /\$500/.test(p.label)), 'budget constraint');
  assert.ok(hasPoint(r, (p) => p.category === 'responsibility'), 'responsibility point');
  const done = r.decisions.find((d) => d.id === 'done');
  assert.equal(done.status, 'confirmed', 'definition of done detected');
  const deadline = r.decisions.find((d) => d.id === 'deadline');
  assert.equal(deadline.status, 'confirmed', 'deadline detected');
  assert.ok(r.checklist.length >= 1, 'checklist has confirmed deliverables');
});

test('very-short: one clear deliverable, most decisions missing', () => {
  const r = analyse(byId['very-short']);
  assert.ok(hasPoint(r, (p) => p.category === 'deliverable' && /landing page/i.test(p.label)), 'landing page found');
  const missing = r.decisions.filter((d) => d.status === 'missing').length;
  assert.ok(missing >= 5, `expected >=5 missing decisions, got ${missing}`);
});

test('vague-only: vague terms flagged, urgency never confirmed', () => {
  const r = analyse(byId['vague-only']);
  const terms = r.vagueFlags.map((v) => v.canonical || v.term.toLowerCase());
  for (const t of ['premium', 'user-friendly', 'asap']) {
    assert.ok(terms.includes(t), `"${t}" must be flagged`);
  }
  const dates = r.points.filter((p) => p.category === 'date');
  assert.ok(dates.length >= 1, 'urgency produces a date point');
  for (const d of dates) assert.notEqual(d.status, 'confirmed', 'ASAP is never Confirmed');
});

test('conditional: tentative wording classified Unclear, not Confirmed', () => {
  const r = analyse(byId['conditional']);
  assert.ok(r.points.length >= 2, 'extracts both tentative deliverables');
  for (const p of r.points) {
    assert.equal(p.status, 'unclear', `"${p.label}" (${p.quote.text}) must be Unclear, never Confirmed`);
  }
  assert.equal(r.brief.fields.find((f) => f.id === 'deliverables').status, 'tbc');
});

test('done-criteria: sign-off wording settles the definition of done', () => {
  const r = analyse(byId['done-criteria']);
  const done = r.decisions.find((d) => d.id === 'done');
  assert.equal(done.status, 'confirmed');
});

test('dates-mixed: ISO and slash dates both extracted', () => {
  const r = analyse(byId['dates-mixed']);
  const joined = r.points.filter((p) => p.category === 'date').map((p) => p.label).join(' | ');
  assert.ok(/2026-01-10/.test(joined), 'ISO date found');
  assert.ok(/12\/05\/2026/.test(joined), 'slash date found');
});

test('responsibilities: who-does-what is extracted', () => {
  const r = analyse(byId['responsibilities']);
  assert.ok(hasPoint(r, (p) => p.category === 'responsibility'), 'responsibility point exists');
});

test('contradictory: both timing readings captured (one confirmed, one vague)', () => {
  const r = analyse(byId['contradictory']);
  const dates = r.points.filter((p) => p.category === 'date');
  assert.ok(dates.some((p) => /15 March 2026/.test(p.label)), 'explicit date found');
  assert.ok(dates.some((p) => /next week/i.test(p.label)), 'relative window found');
  const vagueDates = dates.filter((p) => /next week/i.test(p.label));
  for (const p of vagueDates) assert.notEqual(p.status, 'confirmed');
});

test('long-mixed: multi-section request produces a rich but honest analysis', () => {
  const r = analyse(byId['long-mixed']);
  assert.ok(r.points.length >= 8, `expected >=8 points, got ${r.points.length}`);
  assert.ok(r.decisions.filter((d) => d.status === 'confirmed').length >= 4, 'several decisions confirmed');
  assert.ok(r.questions.length >= 3, 'questions generated');
});

test('deterministic: same input → identical output', () => {
  const a = analyse(byId['detailed-site']);
  const b = analyse(byId['detailed-site']);
  assert.deepEqual(
    { points: a.points, brief: a.brief, questions: a.questions, clarity: a.clarity },
    { points: b.points, brief: b.brief, questions: b.questions, clarity: b.clarity }
  );
});

test('questions: prioritised, deduplicated, capped at 15', () => {
  const r = analyse(byId['vague-website']);
  assert.ok(r.questions.length > 0, 'questions generated');
  const seen = new Set();
  for (const q of r.questions) {
    const key = q.text.toLowerCase();
    assert.ok(!seen.has(key), 'no duplicate questions');
    seen.add(key);
    assert.ok(['high', 'medium', 'low'].includes(q.priority), 'valid priority');
  }
  assert.ok(r.questions.length <= 15, 'capped at 15');
  const rank = { high: 0, medium: 1, low: 2 };
  for (let i = 1; i < r.questions.length; i++) {
    assert.ok(rank[r.questions[i - 1].priority] <= rank[r.questions[i].priority], 'sorted by priority');
  }
});
