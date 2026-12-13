import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { agenda, handoff, maskContacts } from '../js/engine/handoff.js';
import { analyse } from '../js/engine/pipeline.js';
import { integrateClientReply } from '../js/engine/replyIntegrator.js';
import { decodeBriefHash, encodeBriefHash } from '../js/utils/shareHash.js';
import { set, getState, resetAll, undo, historyLength } from '../js/state.js';
import { loadDraft, setEnabled, saveDraft } from '../js/utils/storage.js';

test('agenda ranks required questions first and preserves ties without duplicates', () => {
  const q = [{ text: 'A', priority: 'low' }, { text: ' B ', priority: 'high' },
    { text: 'C', mandatory: true }, { text: 'D', answered: true }, { text: 'b' }, { text: ' ' }];
  assert.deepEqual(agenda(q), [q[2], q[1], q[0]]);
});
test('agenda keeps every mandatory prompt even above three', () => {
  const a = analyse('Need a website.');
  a.questions = Array.from({ length: 5 }, (_, i) => ({ text: 'Q' + i, mandatory: true }));
  assert.equal(handoff(a).shown, 5);
});
test('handoff masks contact values only in preview and distinguishes author edits', () => {
  const a = analyse('Need a website.');
  Object.assign(a.brief.fields[0], { edited: true, status: 'confirmed', value: 'a@example.org +91 98765 43210' });
  const before = structuredClone(a);
  const { text } = handoff(a, { includeFields: true });
  assert.match(text, /author edit.*\[email\] \[phone\]/);
  assert.doesNotMatch(text, /example.org|98765/);
  assert.deepEqual(a, before);
  assert.match(handoff(a, { includeFields: true, mask: false }).text, /a@example.org/);
  assert.equal(maskContacts('50k INR, 1.5 lakh'), '50k INR, 1.5 lakh');
});
test('no open questions does not claim approval', () => {
  assert.match(handoff({ questions: [], contradictions: [] }).text, /review the draft/);
});
test('duplicate reply is rejected without adding another message', () => {
  const a = integrateClientReply(analyse('Need a website.'), 'Budget 50k INR.').analysis;
  assert.equal(integrateClientReply(a, ' Budget 50k INR. ').error, 'duplicate-reply');
  assert.equal(a.thread.length, 2);
});
test('reset is one undo and restores input and template', () => {
  const a = analyse('Need a website.', { templateId: 'website' });
  set({ analysis: a, raw: a.text });
  resetAll();
  assert.equal(historyLength(), 1);
  assert.ok(undo());
  assert.equal(getState().raw, a.text);
  assert.equal(getState().templateId, a.templateId);
});
test('auto-save off removes the copy and malformed data is ignored', () => {
  const map = new Map();
  globalThis.window = { localStorage: { getItem: k => map.get(k), setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) } };
  try {
    setEnabled(true);
    saveDraft({ raw: 'hi', analysis: { ok: true, text: 'hi' } });
    assert.equal(loadDraft(), null);
    saveDraft({ raw: 'hi', analysis: analyse('hi') });
    assert.equal(loadDraft().raw, 'hi');
    setEnabled(false);
    setEnabled(true);
    assert.equal(loadDraft(), null);
  } finally { delete globalThis.window; }
});
test('oversize share fields are not silently truncated', async () => {
  const a = analyse('Need a logo.');
  a.brief.fields[0].value = 'a'.repeat(2001);
  assert.equal(await encodeBriefHash(a), '');
});
test('compressed share expansion is bounded', async () => {
  const data = { v: 1, fields: [], questions: [], checklist: [], padding: 'x'.repeat(300000) };
  const token = deflateRawSync(JSON.stringify(data)).toString('base64url');
  assert.equal(await decodeBriefHash('#brief=z1.' + token), null);
});

test('budget ranges survive handoff masking including non-round amounts', () => {
  for (const text of ['Rs 50000-60000', '₹51234 – 62890', '50000-60000 INR', 'Rs. 50000 - 60000']) {
    assert.equal(maskContacts(text), text);
  }
});
test('dates survive masking without concealing adjacent phone matches', () => {
  for (const dates of ['12.12.2026 - 15.01.2027', '2026-12-12 – 2027-01-15', '1/2/2027 - 5/2/2027']) {
    assert.equal(maskContacts(dates + ' +91 98765 43210'), dates + ' [phone]');
  }
});
test('phone numbers with round endings still get masked', () => {
  assert.equal(maskContacts('Call 98700-65400 or 9876543210'), 'Call [phone] or [phone]');
});
test('Must have belongs to the current speaker, including a builder', () => {
  const a = analyse('Rahul: Need a website.\nMust have: a logo.\nMe: My offer\nMust-have: 5 pages.');
  assert.deepEqual(a.chat.speakers, ['Rahul', 'Me']);
  assert.match(a.clientText, /a logo/);
  assert.ok(a.checklist.some(item => /logo/.test(item.label)));
  assert.ok(!a.points.some(p => /^must[ -]have$/i.test(p.label)));
  assert.doesNotMatch(a.clientText, /5 pages/);
});
