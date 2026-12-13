import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { agenda, handoff, maskContacts } from '../js/engine/handoff.js';
import { analyse } from '../js/engine/pipeline.js';
import { integrateClientReply } from '../js/engine/replyIntegrator.js';
import { decodeBriefHash, encodeBriefHash } from '../js/utils/shareHash.js';
import { set, getState, resetAll, undo, historyLength } from '../js/state.js';
import { loadDraft, setEnabled, saveDraft } from '../js/utils/storage.js';
import { detectScopeCreep, buildScopeCreepReply } from '../js/engine/scopeCreep.js';
import { buildChangeOrderAddendum } from '../js/engine/milestones.js';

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


test('budget labels protect spaced ranges without exposing an adjacent phone', () => {
  for (const label of ['Budget', 'Budget:', 'BUDGET is', 'budget hai', 'Cost', 'Fee']) {
    const amount = label + ' 50000 - 60000';
    assert.equal(maskContacts(amount + ', call 98765-43210'), amount + ', call [phone]');
  }
  assert.equal(maskContacts('Budget contact: 98765-43210'), 'Budget contact: [phone]');
});
test('optional items stay outside scope and prompt a question', () => {
  for (const label of ['Nice to have', 'Nice-to-have', 'NICE TO HAVES', 'Optional', 'Optional features']) {
    const a = analyse(label + ': a shop');
    assert.equal(a.points[0].status, 'unclear');
    assert.equal(a.checklist.length, 0);
    assert.ok(a.questions.some(q => q.topic?.startsWith('optional:')));
    assert.ok(!a.brief.fields.some(f => f.status === 'confirmed' && /shop/.test(f.value)));
  }
});
test('optional lists retain offsets, including numbered bullets and CRLF', () => {
  const a = analyse('Nice to have:\r\n1. a shop\r\n2. a logo\r\n• 5 pages\r\nMust have: a website');
  for (const word of ['shop','logo','pages']) {
    const p = a.points.find(p => p.label.includes(word));
    assert.equal(p.status, 'unclear');
    assert.equal(a.text.slice(p.quote.start,p.quote.end), p.quote.text);
  }
  assert.deepEqual(a.checklist.map(c => c.label), ['a website']);
  assert.equal(a.decisions.find(d => d.id === 'pages').status, 'unclear');
});
test('optional context stops at a new sentence or required heading', () => {
  for (const next of ['. Need a logo.', '; Must have: a logo', ', Required: a logo']) {
    const a = analyse('Nice to have: a shop' + next);
    assert.deepEqual(a.checklist.map(c => c.label), ['a logo']);
  }
});
test('optional heading is not a speaker and cannot include a builder offer', () => {
  const a = analyse('Rahul: Need a website.\nNice to have: a shop\nMe: a logo');
  assert.deepEqual(a.chat.speakers, ['Rahul','Me']);
  assert.deepEqual(a.checklist.map(c => c.label), ['a website']);
  assert.ok(a.points.some(p => p.optional && p.label.includes('shop')));
  assert.ok(!a.points.some(p => p.label.includes('logo')));
});
test('optional scope waits for an explicit client reply before closing the question', () => {
  const a = integrateClientReply(analyse('Need a website.'), 'Nice to have: a shop').analysis;
  assert.ok(a.questions.some(q => q.topic?.startsWith('optional:') && !q.answered));
  const b = integrateClientReply(a, 'We need a shop.').analysis;
  assert.ok(b.questions.some(q => q.topic?.startsWith('optional:') && q.answered));
  assert.ok(b.checklist.some(c => c.label.includes('shop')));
});
test('optional follow-ups cannot become change orders', () => {
  const a = analyse('Need a website.');
  const delta = detectScopeCreep(a, 'Nice to have: a shop');
  assert.equal(delta.totalDeltaCount, 0);
  assert.equal(buildChangeOrderAddendum(a, delta).ok, false);
  assert.match(buildScopeCreepReply(delta), /shop.*later/);
  assert.equal(detectScopeCreep(a, 'A shop would be nice to have.').totalDeltaCount, 0);
  assert.equal(detectScopeCreep(a, 'A shop (optional)').totalDeltaCount, 0);
  const mixed = detectScopeCreep(a, 'Need a logo. Nice to have: a shop');
  assert.deepEqual(mixed.newAsks.map(p => p.label), ['a logo']);
  assert.doesNotMatch(buildChangeOrderAddendum(a, mixed).text, /shop/);
});
test('unrecognised follow-up does not promise agreement', () => {
  const delta = detectScopeCreep(analyse('Need a logo.'), '???');
  assert.doesNotMatch(buildScopeCreepReply(delta), /everything.*matches/i);
});
test('bare optional headings apply to the next line and do not create phantom features', () => {
  const a = analyse('Optional features:\n a shop\nNeed a logo.');
  assert.deepEqual(a.points.map(p => [p.label, p.status]), [['a shop','unclear'],['a logo','confirmed']]);
});
test('parenthesised phone area codes are masked cleanly', () => {
  assert.equal(maskContacts('Call (987) 654-3210'), 'Call [phone]');
});
