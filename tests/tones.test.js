/**
 * F33 — Client reply tone selector templates.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TONES, TONE_LIST, renderQuestionsText } from '../js/data/tones.js';

const QS = [
  { id: 'q1', text: 'By which date do you need this?', priority: 'high' },
  { id: 'q2', text: 'Who provides the images?', priority: 'medium' },
];

test('exactly two tones: concise chat and formal email', () => {
  assert.equal(TONE_LIST.length, 2);
  assert.ok(TONES.chat && TONES.email);
  assert.equal(TONES.chat.label, 'Concise chat');
  assert.equal(TONES.email.label, 'Formal email');
});

test('chat tone keeps priority tags and numbering', () => {
  const text = renderQuestionsText(QS, 'chat');
  assert.ok(text.includes('1. [HIGH] By which date do you need this?'));
  assert.ok(text.includes('2. [MEDIUM] Who provides the images?'));
  assert.ok(!text.includes('[Client name]'), 'chat has no email wrapper');
});

test('email tone wraps questions in a formal message with placeholders', () => {
  const text = renderQuestionsText(QS, 'email');
  assert.ok(text.startsWith('Hi [Client name],'));
  assert.ok(text.includes('1. By which date do you need this?'));
  assert.ok(text.includes('Best regards,'));
  assert.ok(text.includes('[Your name]'));
  assert.ok(!text.includes('[HIGH]'), 'email tone drops chat priority tags');
});

test('unknown or empty tone falls back safely', () => {
  assert.ok(renderQuestionsText(QS, 'nope').length > 0);
  assert.ok(renderQuestionsText([], 'chat').length > 0);
  assert.ok(renderQuestionsText([], 'email').includes('[Client name]'));
});
