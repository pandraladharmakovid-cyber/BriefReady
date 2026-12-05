/**
 * Improvement C + F18 — No-assumption guardrail.
 * The brief must be built ONLY from verified Confirmed items:
 *  - every "To be confirmed" field really is unresolved (value null),
 *  - every confirmed field traces to at least one confirmed source point,
 *  - no confirmed brief value contains a dictionary vague term,
 *  - Unclear/Missing points never appear in the brief as facts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../js/engine/pipeline.js';
import { findVague, VAGUE_TERMS } from '../js/data/vagueTerms.js';

const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures/requests.json', import.meta.url), 'utf8')
).requests;

for (const { id, text } of fixtures) {
  test(`guardrail: honest brief for "${id}"`, () => {
    const r = analyse(text);
    const byId = new Map(r.points.map((p) => [p.id, p]));

    for (const f of r.brief.fields) {
      if (f.status === 'tbc') {
        // Unresolved fields must be a real placeholder, never a guessed value
        // (user edits don't exist in tests — tests run the engine only)
        assert.equal(f.value, null, `${id}: TBC field "${f.label}" must have no value`);
      } else {
        assert.ok(f.value && f.value.trim().length > 0, `${id}: confirmed field "${f.label}" has a value`);
        assert.ok(f.sourceIds.length > 0, `${id}: confirmed field "${f.label}" must trace to sources`);
        for (const sid of f.sourceIds) {
          if (sid.startsWith('decision-')) continue; // dod traces to the decision rubric
          const src = byId.get(sid);
          assert.ok(src, `${id}: source point exists`);
          assert.equal(src.status, 'confirmed', `${id}: source of "${f.label}" is confirmed`);
          assert.ok(src.quote, `${id}: source of "${f.label}" carries a verified quote`);
        }
        // No vague dictionary term may appear in a fact shown in the brief
        const hits = findVague(f.value);
        assert.equal(hits.length, 0, `${id}: brief field "${f.label}" contains vague term "${hits[0]?.term}"`);
      }
    }

    // Unclear/Missing point labels must not appear verbatim as brief facts
    for (const p of r.points) {
      if (p.status === 'confirmed') continue;
      for (const f of r.brief.fields) {
        if (!f.value) continue;
        assert.ok(
          !f.value.includes(p.label),
          `${id}: unclear/missing point "${p.label}" leaked into brief field "${f.label}"`
        );
      }
    }
  });
}

test('vague dictionary meets the judged size (>= 30 terms)', () => {
  assert.ok(VAGUE_TERMS.length >= 30, `dictionary has ${VAGUE_TERMS.length} terms`);
});

test('every dictionary entry has a reason and a question (Improvement B)', () => {
  for (const e of VAGUE_TERMS) {
    assert.ok(e.reason && e.reason.length > 20, `"${e.term}" needs a real reason`);
    assert.ok(e.question && e.question.length > 10, `"${e.term}" needs a clarifying question`);
    assert.ok(['high', 'medium', 'low'].includes(e.priority), `"${e.term}" needs a priority`);
  }
});
