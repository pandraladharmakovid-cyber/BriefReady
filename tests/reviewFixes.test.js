import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../js/engine/pipeline.js';
import { decodeEmlForAnalysis } from '../js/engine/intake.js';
import { buildChangeOrderAddendum, buildMilestonePack } from '../js/engine/milestones.js';
import { buildScopeCreepReply, detectScopeCreep } from '../js/engine/scopeCreep.js';
import { integrateClientReply } from '../js/engine/replyIntegrator.js';
import { verifyQuote } from '../js/engine/verify.js';

const confirmed = (text) => analyse(text).points
  .filter((point) => point.status === 'confirmed' && point.category === 'deliverable')
  .map((point) => point.label.toLowerCase());

test('excluded items are never confirmed', () => {
  assert.deepEqual(confirmed('I do not need a logo, only a website.'), ['a website']);
  assert.deepEqual(confirmed('Website chahiye, blog nahi chahiye'), ['website']);
  assert.deepEqual(confirmed('Nahi chahiye brochure; logo chahiye.'), ['logo']);
  assert.deepEqual(confirmed('The logo is not required; we need a website.'), ['a website']);
  assert.deepEqual(confirmed('Need a logo. The logo is out of scope, but we need a website.'), ['a website']);
  assert.deepEqual(confirmed('I need a website. No blog please.'), ['a website']);
  const excludedFeature = analyse('We need a website with a shopping cart, but we do not want the shopping cart.');
  const cartFeature = excludedFeature.points.find((point) => point.category === 'feature' && /shopping cart/i.test(point.label));
  assert.ok(cartFeature);
  assert.notEqual(cartFeature.status, 'confirmed');

  const excludedHinglishFeature = analyse('Need a website with a shopping cart; shopping cart nahi chahiye.');
  const hinglishCart = excludedHinglishFeature.points.find((point) => point.category === 'feature' && /shopping cart/i.test(point.label));
  assert.ok(hinglishCart);
  assert.notEqual(hinglishCart.status, 'confirmed');
});

test('unlabelled speakers are never guessed', () => {
  assert.deepEqual(confirmed('Priya: I can build 5 pages for 60k\nRahul: ok, need a website'), []);
  const oneNamedSpeaker = analyse('Rahul: Need a website.\nRahul: Add a contact form.');
  assert.equal(oneNamedSpeaker.chat.clientTurnCount, 0);
  assert.equal(oneNamedSpeaker.chat.unassignedTurnCount, 2);
  assert.equal(oneNamedSpeaker.points.length, 0);

  const email = decodeEmlForAnalysis([
    'From: Rahul <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Website request',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    'Need a website.',
  ].join('\r\n'));
  const result = analyse(email);
  assert.equal(result.chat.clientTurnCount, 1);
  assert.equal(result.chat.unassignedTurnCount, 0);
  assert.ok(result.points.length > 0);
});

test('request text after "Thanks" is kept, not mistaken for a signature', () => {
  assert.ok(confirmed('Hi,\nI need a logo.\nThanks\nI also need a brochure.').includes('a brochure'));
  const result = analyse('Need a website.\nThanks,\nThe homepage should include clear pricing and a contact form.');
  assert.ok(result.points.some((point) => point.category === 'deliverable' && /contact form/i.test(point.label)));
});

test('nested multipart .eml keeps its body and ignores attachments', () => {
  const eml = 'From: a@x.com\nContent-Type: multipart/mixed; boundary="a"\n\n--a\n'
    + 'Content-Type: multipart/alternative; boundary="b"\n\n--b\n'
    + 'Content-Type: text/plain\n\nI need a website.\n--b--\n--a\n'
    + 'Content-Type: text/plain; name="attachment.txt"\n'
    + 'Content-Disposition: attachment; filename="attachment.txt"\n\n'
    + 'I also need an online store.\n--a--\n';
  const decoded = decodeEmlForAnalysis(eml);
  assert.match(decoded, /I need a website/);
  assert.doesNotMatch(decoded, /online store/);
});

test('UTF-8 encoded .eml header words are decoded before role parsing', () => {
  const eml = [
    'From: =?UTF-8?Q?Rahul_=28client=29?= <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: =?UTF-8?Q?Website_=E2=80=93_?= =?UTF-8?B?cmVxdWVzdA==?=',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    'Need a website.',
  ].join('\r\n');
  const text = decodeEmlForAnalysis(eml);
  assert.match(text, /From: Rahul \(client\)/);
  assert.match(text, /Subject: Website – request/);
  const result = analyse(text);
  assert.equal(result.chat.clientTurnCount, 1);
  assert.ok(result.points.some((point) => point.category === 'deliverable' && /website/i.test(point.label)));
});

test('conversational headings do not become false chat speakers', () => {
  const result = analyse('Hello team: Need a website.\nAnother thing: Please add a logo.');
  assert.equal(result.chat.isChatLog, false);
  assert.deepEqual(
    result.points.filter((point) => point.category === 'deliverable').map((point) => point.label.toLowerCase()).sort(),
    ['a logo', 'a website']
  );
});

test('Hinglish lists keep both deliverables and content handoffs are responsibilities', () => {
  const list = analyse('logo aur banner banana hai');
  assert.deepEqual(
    list.points.filter((point) => point.category === 'deliverable').map((point) => point.label.toLowerCase()).sort(),
    ['banner', 'logo']
  );
  assert.ok(list.points.filter((point) => point.category === 'deliverable')
    .every((point) => verifyQuote(point.quote, list.text)));

  const handoff = analyse('content hum denge');
  assert.equal(handoff.points.some((point) => point.category === 'deliverable'), false);
  assert.ok(handoff.points.some((point) => point.category === 'responsibility' && /content hum denge/i.test(point.label)));
});

test('a negated WordPress preference is not emitted as a positive platform or deliverable', () => {
  const result = analyse("We don't want WordPress.");
  assert.equal(result.points.some((point) => point.label === 'Platform: WordPress'), false);
  assert.equal(result.points.some((point) => point.category === 'deliverable' && point.status === 'confirmed'), false);
  assert.ok(result.points.some((point) => point.category === 'constraint' && /don't want WordPress/i.test(point.label)));

  const alternative = analyse('No WordPress, use Shopify.');
  assert.equal(alternative.points.some((point) => point.label === 'Platform: WordPress'), false);
  assert.ok(alternative.points.some((point) => point.label === 'Platform: Shopify'));
});

test('change-order removal is separate from additions and constraints', () => {
  const baseline = analyse('We need a 5-page website and a logo.');
  const delta = detectScopeCreep(baseline, 'We no longer need the logo.');
  assert.equal(delta.newAsks.length, 0);
  assert.equal(delta.scopeShifts.length, 0);
  assert.equal(delta.removedItems.length, 1);
  assert.equal(delta.removedItems[0].changeQuote.text, 'We no longer need the logo');
  assert.ok(verifyQuote(delta.removedItems[0].changeQuote, delta.followUpText));
  assert.match(buildScopeCreepReply(delta), /Removed from agreed scope: the logo/);

  const addendum = buildChangeOrderAddendum(baseline, delta);
  assert.equal(addendum.ok, true);
  assert.match(addendum.text, /\nRemoved\n/);
  assert.match(addendum.text, /“We no longer need the logo”/);
  assert.equal(addendum.removedItems.length, 1);
});

test('milestone acceptance includes verified, clearly related client requirements and sign-off wording', () => {
  const requirementAnalysis = analyse('Build a website that must work on mobile.');
  const requirementPack = buildMilestonePack(requirementAnalysis);
  const websiteCheck = requirementPack.deliverableCriteria.find(({ deliverable }) => /website/i.test(deliverable.label));
  assert.ok(websiteCheck);
  assert.match(websiteCheck.acceptance.text, /Client-stated check/);
  assert.ok(websiteCheck.acceptance.text.includes('Build a website that must work on mobile.'));
  assert.ok(websiteCheck.acceptance.clientRequirementQuotes.every((quote) => verifyQuote(quote, quote.sourceText)));

  const followupRequirementPack = buildMilestonePack(analyse('Need a website. It must work on mobile.'));
  const followupWebsiteCheck = followupRequirementPack.deliverableCriteria.find(({ deliverable }) => /website/i.test(deliverable.label));
  assert.ok(followupWebsiteCheck.acceptance.text.includes('It must work on mobile.'));

  const replyBaseline = analyse('Need a website.');
  const replyUpdate = integrateClientReply(replyBaseline, 'The website must work on mobile.');
  const replyPack = buildMilestonePack(replyUpdate.analysis);
  const initialWebsiteCheck = replyPack.deliverableCriteria.find(({ deliverable }) =>
    deliverable.sourceLabel === 'Initial client request' && /website/i.test(deliverable.label)
  );
  assert.ok(initialWebsiteCheck.acceptance.text.includes('The website must work on mobile.'));
  assert.ok(initialWebsiteCheck.acceptance.clientRequirementQuotes.every((quote) => verifyQuote(quote, quote.sourceText)));

  const scopedPack = buildMilestonePack(analyse('Need a website and a logo. The website must work on mobile.'));
  const logoCheck = scopedPack.deliverableCriteria.find(({ deliverable }) => /logo/i.test(deliverable.label));
  assert.ok(logoCheck);
  assert.equal(logoCheck.acceptance.text.includes('The website must work on mobile.'), false);

  const signoffPack = buildMilestonePack(analyse('Need a brochure. Done when the brochure folds to A4.'));
  assert.ok(signoffPack.deliverableCriteria[0].acceptance.text.includes('Done when the brochure folds to A4'));

  const itemSpecificSignoff = buildMilestonePack(analyse('Need a website and a logo. Done when the website works on mobile.'));
  const websiteSignoff = itemSpecificSignoff.deliverableCriteria.find(({ deliverable }) => /website/i.test(deliverable.label));
  const logoSignoff = itemSpecificSignoff.deliverableCriteria.find(({ deliverable }) => /logo/i.test(deliverable.label));
  assert.ok(websiteSignoff.acceptance.text.includes('Done when the website works on mobile'));
  assert.ok(logoSignoff);
  assert.equal(logoSignoff.acceptance.text.includes('Done when the website works on mobile'), false);
});

test('the WhatsApp / Hinglish preset still produces confirmed scope', async () => {
  const { SAMPLES } = await import('../js/data/samples.js');
  const sample = SAMPLES.find((s) => s.id === 'chat-hinglish');
  assert.ok(confirmed(sample.text).includes('3 logos'));
});
