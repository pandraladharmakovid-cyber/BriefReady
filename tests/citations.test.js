/**
 * Improvement A — Verified citations.
 * 100% of cited quotes on all test samples must be exact substrings of the
 * input at the claimed offsets, and every Confirmed point must carry a quote.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse } from '../js/engine/pipeline.js';

const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures/requests.json', import.meta.url), 'utf8')
).requests;

for (const { id, text } of fixtures) {
  test(`citations: every quote in "${id}" is an exact substring`, () => {
    const result = analyse(text);
    assert.equal(result.ok, true, 'analysis must succeed');

    for (const p of result.points) {
      if (!p.quote) continue;
      const { start, end, text: qt } = p.quote;
      assert.ok(start >= 0 && end <= text.length && end > start, `${id}: offsets in range`);
      assert.equal(text.slice(start, end), qt, `${id}: quote matches claimed offsets`);
      assert.ok(text.includes(qt), `${id}: quote is an exact substring of the input`);
    }

    for (const v of result.vagueFlags) {
      assert.equal(text.slice(v.start, v.end), v.quote, `${id}: vague flag locates exactly`);
      assert.ok(text.includes(v.quote), `${id}: vague flag quote is a real substring`);
    }

    for (const d of result.decisions) {
      if (!d.quote) continue;
      const { start, end, text: qt } = d.quote;
      assert.equal(text.slice(start, end), qt, `${id}: decision quote matches offsets`);
    }
  });

  test(`confirmed points always cite a quote in "${id}"`, () => {
    const result = analyse(text);
    for (const p of result.points) {
      if (p.status === 'confirmed') {
        assert.ok(p.quote && p.quote.text, `${id}: confirmed point "${p.label}" must cite`);
      }
    }
    for (const d of result.decisions) {
      if (d.status === 'confirmed') {
        assert.ok(d.quote && d.quote.text, `${id}: confirmed decision "${d.label}" must cite`);
      }
    }
  });
}
