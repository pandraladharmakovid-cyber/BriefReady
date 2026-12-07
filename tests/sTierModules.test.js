/**
 * S-Tier Differentiator Modules Test Suite:
 *   1. Scope-Creep Detector (js/engine/scopeCreep.js)
 *   2. Live Proof Verifier & Benchmark Runner (js/engine/proof.js)
 *   3. Client Reply Integrator & Undoable State (js/engine/replyIntegrator.js, js/state.js)
 *   4. Zero-Server Shareable URL Hash (js/utils/shareHash.js)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../js/engine/pipeline.js';
import { verifyQuote } from '../js/engine/verify.js';
import { detectScopeCreep, buildScopeCreepReply } from '../js/engine/scopeCreep.js';
import { verifyAnalysisLive, runLiveSelfTestSuite } from '../js/engine/proof.js';
import { integrateClientReply } from '../js/engine/replyIntegrator.js';
import {
  encodeBriefHash, decodeBriefHash, encodeBriefHashSync, decodeBriefHashSync,
} from '../js/utils/shareHash.js';
import { BENCHMARK_FIXTURES } from '../js/data/benchmarkFixtures.js';
import { set, getState, updateBriefField, applyClientReply, undo } from '../js/state.js';

test('benchmarkFixtures.js stays 100% synchronised with tests/fixtures/requests.json', () => {
  const jsonFixtures = JSON.parse(
    readFileSync(new URL('./fixtures/requests.json', import.meta.url), 'utf8')
  ).requests;
  assert.deepEqual(BENCHMARK_FIXTURES, jsonFixtures);
});

test('Scope-Creep Detector: flags unagreed follow-up deliverables/shifts with verified quotes', () => {
  const base = analyse(
    'Build a 5-page website for my bakery. Must include a contact form. Budget under $500. Deadline: 15 January 2027.'
  );
  const followUp =
    'Can we also add an online store, a customer blog, and a mobile app? Also keep the contact form, and deliver ASAP by Friday.';
  const delta = detectScopeCreep(base, followUp);

  assert.equal(delta.ok, true);
  assert.ok(delta.newAsks.length >= 2, 'new unagreed deliverables/features flagged');
  assert.ok(delta.scopeShifts.length >= 1, 'deadline/urgency shift flagged');
  assert.ok(delta.alreadyCovered.some((m) => /contact form/i.test(m.label)), 'agreed contact form matched');

  for (const item of [...delta.newAsks, ...delta.scopeShifts, ...delta.alreadyCovered]) {
    assert.ok(verifyQuote(item.quote, delta.followUpText), `quote verified: ${item.label}`);
  }

  const chatReply = buildScopeCreepReply(delta, 'chat');
  const emailReply = buildScopeCreepReply(delta, 'email');
  assert.ok(chatReply.includes('online store'));
  assert.ok(emailReply.includes('Subject: Quick scope check'));
});

test('Scope-Creep Detector: reports zero delta when follow-up repeats agreed items only', () => {
  const base = analyse('Build a landing page with a contact form.');
  const delta = detectScopeCreep(base, 'Just confirming the landing page with a contact form.');
  assert.equal(delta.ok, true);
  assert.equal(delta.totalDeltaCount, 0);
});

test('Live Proof Verifier: passes on all 15 fixtures and catches synthetic tampering', () => {
  for (const fx of BENCHMARK_FIXTURES) {
    const r = analyse(fx.text);
    const proof = verifyAnalysisLive(r);
    assert.equal(proof.ok, true, `live proof must pass for ${fx.id}`);
  }

  // Tamper test: inject an unverified claim into a brief field → verifyAnalysisLive must fail
  const tampered = analyse('Need a landing page.');
  tampered.brief.fields[1].status = 'confirmed';
  tampered.brief.fields[1].value = 'Invented AI chatbot feature';
  tampered.brief.fields[1].sourceIds = [];
  const badProof = verifyAnalysisLive(tampered);
  assert.equal(badProof.ok, false, 'tampered unverified brief claim must fail live proof');
  assert.equal(badProof.guardrailValid, false);
});

test('Live Self-Test Suite: runs all 28 in-browser benchmark assertions with 0 failures', () => {
  const report = runLiveSelfTestSuite();
  assert.equal(report.failed, 0, `unexpected failures: ${JSON.stringify(report.checks.filter((c) => !c.ok))}`);
  assert.equal(report.passed, report.total);
  assert.ok(report.total >= 24);
});

test('Client Reply Integrator: upgrades decisions, verifies reply quotes, preserves user edits, and supports Undo', () => {
  const base = analyse('Build a modern website quickly.');
  set({ raw: base.text, analysis: base }, { silent: true });

  // User manually edits Responsibilities before client replies
  updateBriefField('responsibilities', 'Client provides copy; studio handles photography');

  const replyText =
    'We need 5 pages. Must include a booking system. Budget is $1500. Deadline: 28 February 2027. Hosting on Webflow. Done when sign-off is given.';
  const res = applyClientReply(replyText);

  assert.equal(res.ok, true);
  assert.ok(res.summary.clarityAfter > res.summary.clarityBefore, 'clarity score climbed');
  assert.ok(res.summary.decisionsSettled >= 4, 'at least 4 open decisions settled');
  assert.ok(res.summary.questionsAnswered >= 3, 'matching questions marked Answered');

  const updated = getState().analysis;
  assert.equal(updated.thread.length, 2, 'thread records initial + reply #1');

  // User-edited field was NOT overwritten
  const respField = updated.brief.fields.find((f) => f.id === 'responsibilities');
  assert.equal(respField.value, 'Client provides copy; studio handles photography');
  assert.equal(respField.edited, true);

  // Live proof passes across the multi-message thread
  const proof = verifyAnalysisLive(updated);
  assert.equal(proof.ok, true, 'all citations across initial + reply pass live verification');

  // Undo reverts the reply cleanly
  assert.equal(undo(), true);
  assert.equal(getState().analysis.thread.length, 1);
});

test('Client Reply Integrator: clean deadline answer resolves an earlier timeline contradiction', () => {
  const base = analyse('The website is due by 15 March 2026 and also needed next week.');
  assert.equal(base.brief.fields.find((f) => f.id === 'timeline').status, 'tbc');

  const merged = integrateClientReply(base, 'To clarify, the single confirmed deadline is 25 March 2026.');
  assert.equal(merged.ok, true);
  const tl = merged.analysis.brief.fields.find((f) => f.id === 'timeline');
  assert.equal(tl.status, 'confirmed', 'clean reply resolves the contradiction and settles timeline');
  assert.ok(/25 March 2026/.test(tl.value));
});

test('Zero-Server Shareable URL Hash: both compressed (z1) and sync (u1) codecs round-trip losslessly', async () => {
  const a = analyse(BENCHMARK_FIXTURES[1].text);

  const syncHash = encodeBriefHashSync(a);
  assert.ok(syncHash.startsWith('#brief=u1.'));
  const syncDecoded = decodeBriefHashSync(syncHash);
  assert.ok(syncDecoded);
  assert.equal(syncDecoded.clarity, a.clarity);
  assert.equal(syncDecoded.fields.length, a.brief.fields.length);

  const zHash = await encodeBriefHash(a);
  assert.ok(zHash.startsWith('#brief=z1.') || zHash.startsWith('#brief=u1.'));
  const zDecoded = await decodeBriefHash(zHash);
  assert.deepEqual(zDecoded, syncDecoded);

  // Rejects corrupted or empty hashes safely
  assert.equal(await decodeBriefHash('#brief=z1.not_valid_deflate_bytes!!!'), null);
  assert.equal(decodeBriefHashSync('#other=123'), null);
});
