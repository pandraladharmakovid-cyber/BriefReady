/**
 * Round 3 Modules #1 & #2 + Official Prompt Regression Tests:
 *   - Contradiction & Conflict Radar (dual verified quotes + guardrail holdback + zero milestone false positives)
 *   - Project-Type Brief Templates (adds questions only, never assumptions)
 *   - Hyphenated page counts ("5-page website") & deduplicated questions on the official prompt
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../js/engine/pipeline.js';
import { verifyQuote } from '../js/engine/verify.js';
import { PROJECT_TEMPLATES } from '../js/data/templates.js';

test('official problem statement prompt: exact expected brief + zero duplicate deadline/design questions', () => {
  const text = 'Build a modern website quickly.';
  const r = analyse(text);
  assert.equal(r.ok, true);

  // Only "website" is confirmed; the other 5 brief sections are To be confirmed
  const deliv = r.brief.fields.find((f) => f.id === 'deliverables');
  assert.equal(deliv.status, 'confirmed');
  assert.equal(deliv.value, 'website');
  for (const f of r.brief.fields.filter((x) => x.id !== 'deliverables')) {
    assert.equal(f.status, 'tbc', `${f.id} must be To be confirmed`);
    assert.equal(f.value, null);
  }

  // Both "modern" and "quickly" are flagged as vague terms
  const flagged = r.vagueFlags.map((v) => v.canonical);
  assert.ok(flagged.includes('modern'));
  assert.ok(flagged.includes('quickly'));

  // Semantic deduplication: only ONE deadline question and ONE design-reference question
  const deadlineQs = r.questions.filter((q) => q.topic === 'deadline');
  const designQs = r.questions.filter((q) => q.topic === 'design-refs');
  assert.equal(deadlineQs.length, 1, `expected 1 deadline question, got ${deadlineQs.length}`);
  assert.equal(designQs.length, 1, `expected 1 design question, got ${designQs.length}`);
});

test('hyphenated scope ("5-page website") settles the pages decision as Confirmed', () => {
  const r = analyse('Build a 5-page website for my bakery.');
  const pages = r.decisions.find((d) => d.id === 'pages');
  assert.equal(pages.status, 'confirmed');
  assert.ok(pages.quote && /5-page/i.test(pages.quote.text));
});

test('contradiction radar: explicit date + relative window triggers conflict and holds back Timeline', () => {
  const text = 'The website is due by 15 March 2026 and also needed next week. Budget is $200.';
  const r = analyse(text);
  const tlConflict = r.contradictions.find((c) => c.section === 'timeline');
  assert.ok(tlConflict, 'timeline conflict detected');
  assert.equal(tlConflict.blocksBrief, true);
  assert.ok(verifyQuote(tlConflict.quoteA, text), 'quoteA verified');
  assert.ok(verifyQuote(tlConflict.quoteB, text), 'quoteB verified');

  const timelineField = r.brief.fields.find((f) => f.id === 'timeline');
  assert.equal(timelineField.status, 'tbc', 'contradicted timeline must not appear as settled');
  assert.equal(timelineField.value, null);
  assert.ok(timelineField.conflictIds.includes(tlConflict.id));
});

test('contradiction radar: sequential milestones (start/finish, draft/launch) do NOT false-positive', () => {
  const startFinish = analyse('Start on 2026-01-10, finish by 12/05/2026. Deliver a brochure.');
  assert.equal(
    startFinish.contradictions.filter((c) => c.section === 'timeline').length,
    0,
    'start + finish dates are sequential milestones, not a conflict'
  );

  const draftLaunch = analyse('We need a first draft by 3 March 2027 and full launch by 30 April 2027.');
  assert.equal(
    draftLaunch.contradictions.filter((c) => c.section === 'timeline').length,
    0,
    'first draft + full launch are sequential milestones, not a conflict'
  );
});

test('contradiction radar: direct platform negation ("WordPress" + "no WordPress") holds back Constraints', () => {
  const text = 'Build a site. Hosting on WordPress, no WordPress plugins allowed.';
  const r = analyse(text);
  const c = r.contradictions.find((x) => x.kind === 'constraint-conflict');
  assert.ok(c, 'platform self-contradiction detected');
  assert.ok(verifyQuote(c.quoteA, text));
  assert.ok(verifyQuote(c.quoteB, text));

  const constraintsField = r.brief.fields.find((f) => f.id === 'constraints');
  assert.equal(constraintsField.status, 'tbc');
  assert.equal(constraintsField.value, null);
});

test('contradiction radar: "simple" paired with enterprise benchmark ("like Amazon") flags advisory conflict', () => {
  const text = 'Build a simple website like Amazon for our local shop.';
  const r = analyse(text);
  const c = r.contradictions.find((x) => x.kind === 'simple-vs-benchmark');
  assert.ok(c, 'simple vs benchmark conflict detected');
  assert.ok(verifyQuote(c.quoteA, text));
  assert.ok(verifyQuote(c.quoteB, text));
});

test('project-type templates: never invent facts on vague input, confirm when stated', () => {
  for (const tpl of PROJECT_TEMPLATES) {
    if (tpl.id === 'general') continue;
    const vague = analyse('Need a project soon.', { templateId: tpl.id });
    const tplDecs = vague.decisions.filter((d) => d.isTemplate);
    assert.ok(tplDecs.length >= 2, `${tpl.id} adds template checks`);
    for (const d of tplDecs) {
      assert.notEqual(d.status, 'confirmed', `${tpl.id}:${d.id} must never guess Confirmed`);
    }
  }

  // Branding template confirms formats when explicitly stated
  const explicitBranding = analyse(
    'Design a logo. Deliver SVG and PDF guide with full ownership and 3 initial concepts.',
    { templateId: 'branding' }
  );
  for (const id of ['tpl-formats', 'tpl-rights', 'tpl-concepts']) {
    const d = explicitBranding.decisions.find((x) => x.id === id);
    assert.equal(d.status, 'confirmed', `${id} confirmed by quote`);
    assert.ok(verifyQuote(d.quote, explicitBranding.text));
  }
});
