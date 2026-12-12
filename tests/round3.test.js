/** Round 3 regression suite: intake, milestone/change-order pack, Hinglish, and Studio Playbooks. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../js/engine/pipeline.js';
import { verifyQuote } from '../js/engine/verify.js';
import { decodeEmlForAnalysis } from '../js/engine/intake.js';
import { buildMilestonePack, renderMilestonePackMarkdown, buildChangeOrderAddendum } from '../js/engine/milestones.js';
import { detectScopeCreep } from '../js/engine/scopeCreep.js';
import { integrateClientReply } from '../js/engine/replyIntegrator.js';
import {
  createStudioPlaybookJson,
  validateStudioPlaybook,
  EMPTY_STUDIO_PLAYBOOK,
} from '../js/data/playbooks.js';

function everyPointQuoteIsVerified(analysis) {
  for (const point of analysis.points) {
    const source = point.sourceText || analysis.text;
    assert.ok(verifyQuote(point.quote, source), `${point.label} citation verifies against its source`);
  }
  for (const flag of analysis.vagueFlags) {
    assert.ok(verifyQuote({ start: flag.start, end: flag.end, text: flag.quote }, analysis.text), `${flag.term} offset verifies`);
  }
}

test('Round 3 intake: unlabelled named speakers are never guessed', () => {
  const result = analyse('Rahul: need a website\nPriya: I will build 5 pages for 60k');
  assert.equal(result.chat.isChatLog, true);
  assert.equal(result.chat.clientTurnCount, 0);
  assert.equal(result.chat.unassignedTurnCount, 2);
  assert.equal(result.points.length, 0);
});

test('Round 3 intake: explicit name-role and role-name labels exclude freelancer proposals', () => {
  const cases = [
    'Rahul (client): need a website\nPriya (freelancer): I will build 5 pages for 60k',
    'Freelancer - Priya: I will build 5 pages for 60k\nClient - Rahul: Need a website',
    'Client: Need a website\nFreelancer: I will build 7 pages for 80k',
  ];
  for (const text of cases) {
    const result = analyse(text);
    assert.equal(result.chat.isChatLog, true);
    assert.ok(result.chat.builderTurnCount >= 1);
    assert.ok(result.points.some((point) => /website/i.test(point.label)));
    assert.equal(result.points.some((point) => /5 pages|7 pages|60k|80k/i.test(point.label)), false);
    everyPointQuoteIsVerified(result);
  }
});

test('Round 3 intake: builder-only transcript produces no client-confirmed points', () => {
  const result = analyse('Freelancer: I will build 10 pages for $900.\nMe: I can start tomorrow.');
  assert.equal(result.chat.clientTurnCount, 0);
  assert.equal(result.chat.builderTurnCount, 2);
  assert.equal(result.points.length, 0);
  assert.equal(result.brief.fields.find((field) => field.id === 'deliverables').status, 'tbc');
});

test('Round 3 intake: Slack-style name/timestamp blocks preserve client speaker and offsets', () => {
  const text = 'Rahul (client)\n10:15 AM\nNeed a 4-page website.\nPriya (freelancer)\n10:16 AM\nI will build 9 pages for 60k.';
  const result = analyse(text);
  assert.equal(result.chat.isChatLog, true);
  assert.equal(result.chat.format, 'slack');
  assert.equal(result.chat.clientTurnCount, 1);
  assert.equal(result.chat.builderTurnCount, 1);
  assert.equal(result.points.some((point) => /9 pages|60k/i.test(point.label)), false);
  everyPointQuoteIsVerified(result);
});

test('Round 3 intake: email headers, quoted replies, and signatures are stripped without offset drift', () => {
  const text = [
    'From: Rahul (client) <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Website request',
    'Date: Tue, 10 Dec 2026 10:00:00 +0000',
    '',
    'Need a 5-page website and a contact form. Budget is $500.',
    'On Mon, Dec 1, Priya wrote:',
    '> I can build 99 pages for $9,999.',
    '> The online store is included in my quote.',
    '',
  ].join('\n');
  const result = analyse(text);
  assert.equal(result.chat.isEmail, true);
  assert.equal(result.chat.emailHeaderCount, 1);
  assert.ok(result.chat.emailHeaderLineCount >= 5);
  assert.ok(result.chat.quotedLineCount >= 3);
  assert.equal(result.points.some((point) => /99 pages|9,999|online store/i.test(point.label)), false);
  assert.ok(result.points.some((point) => /5-page website/i.test(point.label)));
  assert.ok(result.points.some((point) => /\$500/.test(point.label)));
  everyPointQuoteIsVerified(result);

  const signatureOnly = analyse('From: Rahul (client) <rahul@example.test>\nTo: Priya <priya@example.test>\nSubject: Brief\n\nNeed a logo.\n\nRegards,\nRahul Sharma\n+91 90000 00000');
  assert.ok(signatureOnly.chat.signatureLineCount >= 2);
  assert.equal(signatureOnly.points.some((point) => /90000|Rahul Sharma/i.test(point.label)), false);

  const jobTitleSignature = analyse([
    'From: Rahul <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Intro',
    '',
    'Let us discuss the project.',
    '',
    'Regards,',
    'Director, Acme Website Design',
    '+91 90000 00000',
  ].join('\n'));
  assert.ok(jobTitleSignature.chat.signatureLineCount >= 3);
  assert.equal(jobTitleSignature.points.some((point) => /website/i.test(point.label)), false);

  const chainText = [
    'From: Rahul (client) <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Project scope',
    '',
    'Need a 5-page website.',
    '',
    'From: Priya (freelancer) <priya@example.test>',
    'To: Rahul <rahul@example.test>',
    'Subject: Re: Project scope',
    '',
    'I will build 10 pages for 60k.',
  ].join('\n');
  const chain = analyse(chainText);
  assert.equal(chain.chat.emailHeaderCount, 2);
  assert.equal(chain.chat.clientTurnCount, 1);
  assert.equal(chain.chat.builderTurnCount, 1);
  assert.ok(chain.points.some((point) => /5-page website/i.test(point.label)));
  assert.equal(chain.points.some((point) => /10 pages|60k/i.test(point.label)), false);
  everyPointQuoteIsVerified(chain);
});

test('Round 3 intake: email from an explicitly named freelancer cannot become client scope', () => {
  const text = [
    'From: Priya (freelancer) <priya@example.test>',
    'To: Rahul <rahul@example.test>',
    'Subject: My proposal',
    '',
    'I will build 8 pages for $1,500.',
  ].join('\n');
  const result = analyse(text);
  assert.equal(result.chat.builderTurnCount, 1);
  assert.equal(result.chat.clientTurnCount, 0);
  assert.equal(result.points.length, 0);
});

test('Round 3 intake: .eml decoder handles quoted-printable, MIME text/plain, and base64 locally', () => {
  const quotedPrintable = [
    'From: Rahul (client) <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Website request',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    'Need a 5-page website. Budget is =24500.',
  ].join('\r\n');
  const decoded = decodeEmlForAnalysis(quotedPrintable);
  assert.ok(decoded.includes('Budget is $500'));
  const result = analyse(decoded);
  assert.ok(result.points.some((point) => /\$500/.test(point.label)));
  everyPointQuoteIsVerified(result);

  const multipartBase64 = [
    'From: Rahul (client) <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: Request',
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="brief-boundary"',
    '',
    '--brief-boundary',
    'Content-Type: text/html',
    'Content-Transfer-Encoding: base64',
    '',
    'PHA+ignored html part</p>',
    '--brief-boundary',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    'TmVlZCBhIGxvZ28gYW5kIGEgd2Vic2l0ZS4=',
    '--brief-boundary--',
  ].join('\r\n');
  const plain = decodeEmlForAnalysis(multipartBase64);
  assert.ok(plain.includes('Need a logo and a website.'));
  assert.equal(plain.includes('ignored html part'), false);
  everyPointQuoteIsVerified(analyse(plain));

  const htmlOnly = [
    'From: Rahul (client) <rahul@example.test>',
    'To: Priya <priya@example.test>',
    'Subject: HTML request',
    'Content-Type: text/html; charset=UTF-8',
    '',
    '<p>Need a website &#x110000;.</p>',
  ].join('\n');
  const htmlText = decodeEmlForAnalysis(htmlOnly);
  assert.match(htmlText, /Need a website/);
  assert.match(htmlText, /�/);
  everyPointQuoteIsVerified(analyse(htmlText));

  const freelancerEml = [
    'From: Priya (freelancer) <priya@example.test>',
    'To: Rahul <rahul@example.test>',
    'Subject: Proposal',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    'I will build 8 pages for $1,500.',
  ].join('\n');
  const freelancerMessage = analyse(decodeEmlForAnalysis(freelancerEml));
  assert.equal(freelancerMessage.chat.builderTurnCount, 1);
  assert.equal(freelancerMessage.chat.clientTurnCount, 0);
  assert.equal(freelancerMessage.points.length, 0);
});

test('Claude extraction gaps: business cards and named pages in lists are all extracted', () => {
  const items = analyse('a logo, a business card and a brochure');
  for (const label of ['a logo', 'a business card', 'a brochure']) {
    assert.ok(items.points.some((point) => point.category === 'deliverable' && point.label.toLowerCase() === label));
  }
  const pages = analyse('a Home page, About page and Contact page');
  for (const label of ['a home page', 'about page', 'contact page']) {
    assert.ok(pages.points.some((point) => point.category === 'deliverable' && point.label.toLowerCase() === label));
  }
  everyPointQuoteIsVerified(items);
  everyPointQuoteIsVerified(pages);
});

test('Round 3 Hinglish lexicon: compound style, lakh/k budget, regional low-budget, and timing are classified conservatively', () => {
  const text = 'Thoda modern website chahiye, budget 50k INR, kal tak. Shayad add a blog baad mein.';
  const result = analyse(text);
  const style = result.vagueFlags.find((flag) => flag.canonical === 'thoda modern');
  assert.ok(style);
  assert.ok(verifyQuote({ start: style.start, end: style.end, text: style.quote }, text));
  const site = result.points.find((point) => /website/i.test(point.label));
  assert.equal(site.status, 'unclear');
  const money = result.points.find((point) => point.isMoney);
  assert.equal(money.label, 'budget 50k INR');
  assert.equal(money.status, 'confirmed');
  assert.ok(result.points.some((point) => /kal tak/i.test(point.label) && point.status === 'unclear'));
  assert.ok(result.points.some((point) => /a blog/i.test(point.label) && point.status === 'unclear'));
  everyPointQuoteIsVerified(result);

  for (const textCase of ['Budget lagbhag 1.5 lakh INR', 'Budget kam hai', 'Kam budget hai']) {
    const r = analyse(textCase);
    assert.ok(r.points.some((point) => point.isMoney && point.status === 'unclear'), `${textCase} is not falsely confirmed`);
  }
});

test('Studio Playbook schema: import/export round-trip, bounds, and duplicate protection', () => {
  const playbook = {
    schemaVersion: 1,
    name: 'Bakery Studio',
    redFlagWords: [{ term: 'rush fee later', reason: 'Payment timing is unsettled.', question: 'When is the fee due?', priority: 'high' }],
    mandatoryQuestions: [{ question: 'Who gives final approval?', priority: 'high' }],
  };
  const validated = validateStudioPlaybook(playbook);
  assert.equal(validated.ok, true);
  const exported = createStudioPlaybookJson(validated.playbook);
  assert.deepEqual(validateStudioPlaybook(JSON.parse(exported)).playbook, validated.playbook);
  const duplicate = validateStudioPlaybook({ ...playbook, redFlagWords: [...playbook.redFlagWords, playbook.redFlagWords[0]] });
  assert.equal(duplicate.ok, false);
  assert.ok(duplicate.errors.some((error) => /duplicate/i.test(error)));
  assert.equal(validateStudioPlaybook({ ...EMPTY_STUDIO_PLAYBOOK, schemaVersion: 99 }).ok, false);
});

test('Studio Playbook engine: custom phrase citations are literal, offset-verified, and related candidates become Unclear', () => {
  const playbook = {
    schemaVersion: 1,
    name: 'Studio',
    redFlagWords: [{ term: 'quick-turn', reason: 'Turnaround is undefined.', question: 'What exact delivery date do you need?', priority: 'high' }],
    mandatoryQuestions: [{ question: 'Who signs off the final design?', priority: 'high' }],
  };
  const text = 'Build a quick-turn website.';
  const result = analyse(text, { playbook });
  const flag = result.vagueFlags.find((item) => item.source === 'playbook');
  assert.ok(flag);
  assert.equal(flag.quote, 'quick-turn');
  assert.ok(verifyQuote({ start: flag.start, end: flag.end, text: flag.quote }, text));
  const deliverable = result.points.find((point) => point.category === 'deliverable');
  assert.equal(deliverable.status, 'unclear');
  assert.match(deliverable.reason, /Studio Playbook red flag/);
  assert.ok(result.questions.some((question) => question.mandatory && question.text === 'Who signs off the final design?'));
  assert.equal(result.brief.fields.find((field) => field.id === 'deliverables').status, 'tbc');
  everyPointQuoteIsVerified(result);

  const literal = analyse('Release v1.0, not v1x0.', { playbook: {
    schemaVersion: 1,
    name: 'Literal punctuation',
    redFlagWords: [{ term: 'v1.0', reason: 'Version policy is unclear.', question: 'Which version is required?', priority: 'medium' }],
    mandatoryQuestions: [],
  } });
  const literalFlags = literal.vagueFlags.filter((item) => item.source === 'playbook');
  assert.equal(literalFlags.length, 1, 'regex punctuation stays literal and does not match v1x0');
  assert.equal(literalFlags[0].quote, 'v1.0');
  everyPointQuoteIsVerified(literal);
});

test('Studio Playbook: mandatory prompts remain present and no Playbook question invents a fact', () => {
  const playbook = {
    schemaVersion: 1,
    name: 'Required intake',
    redFlagWords: [],
    mandatoryQuestions: Array.from({ length: 10 }, (_, i) => ({ question: `Studio question ${i + 1}?`, priority: 'medium' })),
  };
  const result = analyse('Build a website.', { playbook });
  const mandatory = result.questions.filter((question) => question.mandatory);
  assert.equal(mandatory.length, 10);
  assert.ok(mandatory.every((question) => question.source === 'playbook'));
  assert.equal(result.brief.fields.find((field) => field.id === 'responsibilities').status, 'tbc');
});

test('Milestone pack: phases, every deliverable criterion, and verified client statements only', () => {
  const text = 'Need a 3-page website and 2 banners. Budget under $800. Deadline: 15 March 2027. Out of scope: mobile app. Done when all pages pass client testing.';
  const analysis = analyse(text);
  const pack = buildMilestonePack(analysis);
  assert.equal(pack.ok, true);
  assert.deepEqual(pack.milestones.map((milestone) => milestone.name), ['Discovery', 'Review', 'Handover']);
  assert.equal(pack.deliverables.length, 2);
  assert.equal(pack.deliverableCriteria.length, pack.deliverables.length);
  assert.ok(pack.deliverableCriteria.every(({ acceptance }) => acceptance.text.includes('Presence/count check')));
  assert.ok(pack.targetDeadline);
  assert.ok(pack.milestones.every((milestone) => milestone.date === 'To be confirmed'), 'no phase is assigned a generic project deadline');
  assert.ok(pack.deadlines[0].label.includes('15 March 2027'));
  assert.equal(pack.constraints.some((item) => item.label.includes('$800')), true);
  assert.ok(pack.outOfScope.some((quote) => quote.text.includes('Out of scope: mobile app')));
  const contrastScope = analyse('Out of scope: mobile app, but include a brochure.');
  assert.equal(contrastScope.points.some((point) => /mobile app/i.test(point.label)), false);
  assert.ok(contrastScope.points.some((point) => point.label === 'a brochure' && point.status === 'confirmed'));
  assert.ok(buildMilestonePack(contrastScope).outOfScope.some((quote) => quote.text === 'Out of scope: mobile app'));
  for (const item of [...pack.deliverables, ...pack.constraints, ...pack.deadlines]) {
    assert.ok(verifyQuote(item.quote, item.sourceText));
  }
  const markdown = renderMilestonePackMarkdown(pack);
  assert.match(markdown, /Draft Milestone & Sign-off Pack/);
  assert.match(markdown, /quality thresholds remain To be confirmed/i);
  assert.match(markdown, /Client-stated dates \(phase assignment not stated\)/);
  assert.match(markdown, /Deadline: 15 March 2027 — client quote/);
  assert.doesNotMatch(markdown, /Date: Client-stated target: Deadline: 15 March 2027/);
});

test('Milestone pack: unresolved/contradicted facts and user promotions cannot appear client-confirmed', () => {
  const uncertain = analyse('Build a website. Deadline 15 March 2027 and also next week.');
  const pack = buildMilestonePack(uncertain);
  assert.equal(pack.deadlines.length, 0, 'contradicted timeline is not scheduled');
  assert.equal(pack.targetDeadline, null);
  assert.ok(pack.openItems.some((item) => item.label === 'Deadline'));

  const promoted = analyse('Maybe a mobile app.');
  const deliverable = promoted.points.find((point) => point.category === 'deliverable');
  if (deliverable) {
    deliverable.status = 'confirmed';
    deliverable.source = 'user';
  }
  const promotedPack = buildMilestonePack(promoted);
  assert.equal(promotedPack.deliverables.length, 0, 'a freelancer promotion is not a client-confirmed deliverable');
});

test('Milestone pack: client-reply deliverables retain source-message provenance', () => {
  const baseline = analyse('Build a modern website.');
  const merged = integrateClientReply(baseline, 'We need a 4-page website and 2 banners.');
  assert.equal(merged.ok, true);
  const pack = buildMilestonePack(merged.analysis);
  const replyItems = pack.deliverables.filter((item) => item.source === 'reply');
  assert.ok(replyItems.length >= 2);
  assert.ok(replyItems.every((item) => item.sourceLabel.includes('Client reply')));
  assert.ok(pack.deliverables.every((item) => verifyQuote(item.quote, item.sourceText)));
});

test('Change-order addendum: one-click content contains verified delta quotes and no invented price/date', () => {
  const baseline = analyse('Build a 5-page website for my bakery. Budget under $500.');
  const delta = detectScopeCreep(baseline, 'Please add an online store and make it live by Friday.');
  const addendum = buildChangeOrderAddendum(baseline, delta);
  assert.equal(addendum.ok, true);
  assert.match(addendum.text, /not approved or agreed/i);
  assert.match(addendum.text, /“an online store”|“online store”/i);
  assert.match(addendum.text, /“by Friday”/i);
  assert.match(addendum.text, /Price \/ fee impact: To be confirmed/);
  assert.match(addendum.text, /Schedule \/ milestone impact: To be confirmed/);
  for (const item of [...addendum.additions, ...addendum.shifts]) {
    assert.ok(verifyQuote(item.quote, delta.followUpText));
  }
  const none = detectScopeCreep(baseline, 'Just confirming the 5-page website.');
  assert.equal(buildChangeOrderAddendum(baseline, none).error, 'no-change-detected');

  const userPromoted = analyse('Build a website.');
  userPromoted.points.find((point) => point.category === 'deliverable').source = 'user';
  userPromoted.brief.fields.find((field) => field.id === 'deliverables').source = 'user';
  const deltaAgainstUserEdit = detectScopeCreep(userPromoted, 'Please add a booking system.');
  assert.ok(deltaAgainstUserEdit.newAsks.some((item) => /booking system/i.test(item.label)));
  assert.ok(!buildChangeOrderAddendum(userPromoted, deltaAgainstUserEdit).text.includes('website — client quote'));
  assert.match(buildChangeOrderAddendum(userPromoted, deltaAgainstUserEdit).text, /No verified client-confirmed deliverable/);
});
