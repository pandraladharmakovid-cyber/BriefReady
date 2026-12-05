/**
 * Improvement B — Vague-term dictionary tests.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VAGUE_TERMS, findVague } from '../js/data/vagueTerms.js';

test('dictionary has at least 30 unique terms', () => {
  assert.ok(VAGUE_TERMS.length >= 30, `got ${VAGUE_TERMS.length}`);
  const terms = VAGUE_TERMS.map((e) => e.term.toLowerCase());
  assert.equal(new Set(terms).size, terms.length, 'terms must be unique');
});

test('findVague locates exact offsets for known text', () => {
  const text = 'Make it modern and simple, but ASAP.';
  const flags = findVague(text);
  const canon = flags.map((f) => f.canonical);
  assert.ok(canon.includes('modern'));
  assert.ok(canon.includes('simple'));
  assert.ok(canon.includes('asap'));
  for (const f of flags) {
    assert.equal(text.slice(f.start, f.end), f.quote, 'offset locates the quote exactly');
    assert.ok(f.reason.length > 20, 'reason present');
    assert.ok(f.question.length > 10, 'question present');
  }
});

test('word boundaries: no false matches inside longer words', () => {
  const flags = findVague('The template is customized and simplistic.');
  const canon = flags.map((f) => f.canonical.toLowerCase());
  assert.ok(!canon.includes('simple'), 'must not match inside "simplistic"');
  assert.ok(!canon.includes('clean'), 'no clean term in this text');
});

test('multi-word terms match as phrases', () => {
  const flags = findVague('We need this as soon as possible please.');
  assert.ok(flags.some((f) => f.canonical === 'as soon as possible'), 'phrase matched');
});

test('overlap handling: longer phrase wins over inner words', () => {
  const flags = findVague('Deliver as soon as possible.');
  const asap = flags.filter((f) => f.canonical === 'as soon as possible');
  assert.equal(asap.length, 1, 'one phrase match');
  const inner = flags.filter((f) => f.start >= asap[0].start && f.end <= asap[0].end && f.canonical !== 'as soon as possible');
  assert.equal(inner.length, 0, 'no nested flags inside the phrase');
});
