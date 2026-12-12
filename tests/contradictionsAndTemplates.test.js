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

test('hedged or undecided budgets ("around 500 or 1000", "$500 or $1000", "~$800") are always Unclear', () => {
  for (const sample of [
    'Budget around 500 or 1000',
    'Budget around $500 or $1000',
    'Budget ~$800',
    'Price between $500 and $1000',
  ]) {
    const r = analyse(sample);
    assert.ok(r.points.length >= 1, `extracted budget point for "${sample}"`);
    for (const p of r.points) {
      assert.equal(p.status, 'unclear', `"${p.label}" in "${sample}" must be Unclear, never Confirmed`);
    }
    const budgetDec = r.decisions.find((d) => d.id === 'budget');
    assert.equal(budgetDec.status, 'unclear', `budget decision for "${sample}" must be Unclear`);
    const constraintsField = r.brief.fields.find((f) => f.id === 'constraints');
    assert.equal(constraintsField.status, 'tbc', 'hedged budget must not enter brief as Confirmed');
  }
});

test('no duplicate points or false deliverables on "Need it live by 15 March" & "Must work on mobile"', () => {
  const rDate = analyse('Need it live by 15 March');
  assert.equal(rDate.points.length, 1, 'single date point only');
  assert.equal(rDate.points[0].category, 'date');
  assert.equal(rDate.points[0].status, 'confirmed');
  assert.equal(rDate.contradictions.length, 0, 'no self-contradiction from overlapping date patterns');

  const rMob = analyse('Must work on mobile');
  assert.equal(rMob.points.length, 1, '"Must work on mobile" must not be listed twice');
  assert.equal(rMob.points[0].category, 'constraint');
});

test('bare weekdays ("Deadline is Friday", "Deadline is Friday but could be next week") are detected as Unclear', () => {
  const single = analyse('Deadline is Friday.');
  const fri = single.points.find((p) => p.category === 'date' && /friday/i.test(p.label));
  assert.ok(fri, 'bare "Friday" is detected');
  assert.equal(fri.status, 'unclear', 'bare weekday without calendar date is Unclear');

  const mixed = analyse('Deadline is Friday but could be next week');
  const dates = mixed.points.filter((p) => p.category === 'date');
  assert.ok(dates.some((p) => /friday/i.test(p.label)), 'Friday extracted');
  assert.ok(dates.some((p) => /next week/i.test(p.label)), 'next week extracted');
  for (const d of dates) assert.equal(d.status, 'unclear', 'neither unanchored timing is Confirmed');
  assert.equal(mixed.decisions.find((x) => x.id === 'deadline').status, 'unclear');
});

test('mixed-language / Hinglish input never fabricates Confirmed claims', async () => {
  const text = 'Bhai ek modern website chahiye jaldi, kal tak batao, budget around 500 or 1000.';
  const r = analyse(text);
  assert.equal(r.ok, true);
  for (const p of r.points) {
    assert.ok(verifyQuote(p.quote, text), 'every quote is an exact substring');
  }
  assert.ok(r.vagueFlags.some((v) => v.canonical === 'modern'), 'flags English vague term inside Hinglish');
  const budgetDec = r.decisions.find((d) => d.id === 'budget');
  assert.equal(budgetDec.status, 'unclear');
  for (const id of ['features', 'timeline', 'constraints', 'responsibilities', 'dod']) {
    const f = r.brief.fields.find((x) => x.id === id);
    assert.equal(f.status, 'tbc', `${id} stays To be confirmed on mixed-language input`);
  }

  // Also verify js/ui/clarityScore.js exports a real implementation (zero stub files)
  const mod = await import('../js/ui/clarityScore.js');
  assert.equal(typeof mod.renderClarityScore, 'function');
});

test('sentence-boundary budget isolation: page name "About" never downgrades explicit "$800 max" cap', () => {
  const r = analyse('5 pages: Home, Menu, About, Contact. Budget is $800 max.');
  const deliv = r.points.find((p) => p.category === 'deliverable');
  assert.ok(deliv);
  assert.equal(deliv.label, '5 pages');
  assert.equal(deliv.status, 'confirmed');

  const money = r.points.find((p) => p.isMoney);
  assert.ok(money, 'budget constraint is extracted');
  assert.equal(money.label, 'Budget is $800 max');
  assert.equal(money.status, 'confirmed', '"About" in prior sentence must not poison budget cap');
  assert.equal(r.decisions.find((d) => d.id === 'budget').status, 'confirmed');
  assert.equal(r.brief.fields.find((f) => f.id === 'constraints').value, 'Budget is $800 max');
});

test('trailing, ballpark, open, and regional Rs/INR budget hedges are extracted as Unclear (while caps confirm)', () => {
  const unclearCases = [
    'Budget is 500, maybe more',
    'Budget is ballpark 500',
    'Budget is Rs 50,000-60,000',
    '₹50,000–60,000',
    'Budget flexible',
  ];
  for (const text of unclearCases) {
    const r = analyse(text);
    const mp = r.points.find((p) => p.isMoney);
    assert.ok(mp, `expected money point for "${text}"`);
    assert.equal(mp.status, 'unclear', `"${text}" must be Unclear, never Confirmed`);
    assert.equal(r.decisions.find((d) => d.id === 'budget').status, 'unclear');
    assert.equal(r.brief.fields.find((f) => f.id === 'constraints').status, 'tbc');
  }

  for (const confirmedText of ['Budget under 1k', 'Budget is Rs 25,000']) {
    const r = analyse(confirmedText);
    const mp = r.points.find((p) => p.isMoney);
    assert.ok(mp, `expected money point for "${confirmedText}"`);
    assert.equal(mp.status, 'confirmed', `"${confirmedText}" should be Confirmed`);
    assert.equal(r.decisions.find((d) => d.id === 'budget').status, 'confirmed');
  }
});

test('conflicting or alternative responsibilities trigger Contradiction Radar and hold back Responsibilities as TBC', () => {
  for (const text of [
    'I will provide the content, or maybe you can write it',
    'I will provide all the content. You will write the content.',
  ]) {
    const r = analyse(text);
    assert.ok(
      r.contradictions.some((c) => c.kind === 'responsibility-conflict' && c.blocksBrief),
      `expected responsibility-conflict on "${text}"`
    );
    assert.equal(r.points.some((p) => p.category === 'deliverable'), false, 'handoff clause must not create false deliverable');
    assert.equal(r.points.some((p) => p.status === 'confirmed'), false, 'neither conflicting handoff may be Confirmed');
    assert.equal(r.decisions.find((d) => d.id === 'content').status, 'unclear');
    assert.equal(r.brief.fields.find((f) => f.id === 'responsibilities').status, 'tbc');
  }

  // Distinct asset domains ("copy" vs "hosting") must NOT false-positive
  const cleanSplit = analyse('We will write the copy; you supply hosting and domain.');
  assert.equal(cleanSplit.contradictions.length, 0);
  assert.equal(cleanSplit.brief.fields.find((f) => f.id === 'responsibilities').status, 'confirmed');
});

test('full-clause Definition of Done extraction populates Step 2 Review and Draft Brief (and blocks vague criteria)', () => {
  const clearDod = analyse('Site is done when I can place a test order.');
  const dodPt = clearDod.points.find((p) => p.category === 'dod');
  assert.ok(dodPt, 'dod point extracted into Step 2 review');
  assert.equal(dodPt.status, 'confirmed');
  assert.equal(dodPt.label, 'Site is done when I can place a test order');
  assert.equal(clearDod.brief.fields.find((f) => f.id === 'dod').value, 'Site is done when I can place a test order');

  const vagueDod = analyse('Site is done when it looks modern and clean.');
  const vPt = vagueDod.points.find((p) => p.category === 'dod');
  assert.ok(vPt);
  assert.equal(vPt.status, 'unclear', 'vague done-criteria must be Unclear');
  assert.equal(vagueDod.brief.fields.find((f) => f.id === 'dod').status, 'tbc');
});

test('hedged or deferred deliverables, features, and dates are NEVER Confirmed', () => {
  const hedgedInputs = [
    'Also maybe a website',
    'Perhaps an online store later',
    'Possibly a landing page',
    'We might need a mobile app',
    'If possible, add a blog section. Maybe a shop too.',
    'Maybe include a contact form',
    'Deadline could be 15 March 2027',
  ];
  for (const text of hedgedInputs) {
    const r = analyse(text);
    assert.ok(r.points.length >= 1, `expected at least 1 extracted point on "${text}"`);
    assert.equal(
      r.points.some((p) => p.status === 'confirmed'),
      false,
      `"${text}" must produce 0 Confirmed points (got ${JSON.stringify(r.points)})`
    );
    for (const f of r.brief.fields) {
      assert.equal(f.status, 'tbc', `"${text}" must keep brief field "${f.id}" as TBC`);
    }
  }

  // Polite client requests ("Could you build...") must still confirm concrete deliverables
  const polite = analyse('Could you build a 5-page website?');
  const deliv = polite.points.find((p) => p.category === 'deliverable');
  assert.ok(deliv);
  assert.equal(deliv.status, 'confirmed');
});

test('decimal budgets ("1.5 lakh", "2.5k", "1.5 crore") and dotted abbreviations ("Rs. 50,000") stay unified', () => {
  const confirmedDecimals = [
    { text: 'Budget is 1.5 lakh', expected: 'Budget is 1.5 lakh' },
    { text: 'Budget is 2.5k', expected: 'Budget is 2.5k' },
    { text: 'Budget is 1.5 crore', expected: 'Budget is 1.5 crore' },
    { text: 'Budget is Rs. 50,000', expected: 'Budget is Rs. 50,000' },
  ];
  for (const { text, expected } of confirmedDecimals) {
    const r = analyse(text);
    const moneyPts = r.points.filter((p) => p.isMoney);
    assert.equal(moneyPts.length, 1, `"${text}" must not split into multiple points`);
    assert.equal(moneyPts[0].label, expected);
    assert.equal(moneyPts[0].status, 'confirmed');
    assert.equal(r.brief.fields.find((f) => f.id === 'constraints').value, expected);
  }

  for (const hedgedDecimal of ['Budget is around 1.5 lakh', 'Budget is 1.5 to 2 lakh', 'Budget is approx. $500']) {
    const r = analyse(hedgedDecimal);
    const moneyPts = r.points.filter((p) => p.isMoney);
    assert.equal(moneyPts.length, 1, `"${hedgedDecimal}" must stay a single point`);
    assert.equal(moneyPts[0].status, 'unclear');
  }
});

test('competing budget figures ("Budget is $500. Maybe up to $700") flag budget-conflict and hold back Constraints', () => {
  for (const text of ['Budget is $500. Maybe up to $700', 'Budget is $500. Maximum budget is $900.']) {
    const r = analyse(text);
    assert.ok(
      r.contradictions.some((c) => c.kind === 'budget-conflict' && c.blocksBrief),
      `expected budget-conflict on "${text}"`
    );
    assert.equal(r.points.some((p) => p.isMoney && p.status === 'confirmed'), false);
    assert.equal(r.decisions.find((d) => d.id === 'budget').status, 'unclear');
    assert.equal(r.brief.fields.find((f) => f.id === 'constraints').status, 'tbc');
  }

  // Distinct phase budgets ("Phase 1 ... Phase 2 ...") must NOT false-positive
  const phased = analyse('Phase 1 budget is $500, Phase 2 budget is $800.');
  assert.equal(phased.contradictions.length, 0);
});

test('approximate or range page counts ("around 6 pages", "5-7 pages") are Unclear and non-money units ("within 5 working days") never trigger money points', () => {
  for (const text of ['Need around 6 pages', 'Build a site with 5-7 pages']) {
    const r = analyse(text);
    assert.equal(r.decisions.find((d) => d.id === 'pages').status, 'unclear');
    assert.equal(r.points.some((p) => /^pages?$|^\d+\s+pages?$/i.test(p.label) && p.status === 'confirmed'), false);
  }
  const workingDays = analyse('We will approve within 5 working days.');
  assert.equal(workingDays.points.some((p) => p.isMoney), false);
});

test('Round 3: multi-deliverable & page-count extraction ("3 logos and 2 banners", "website with 5 pages") with clean verb-trimmed quotes', () => {
  const logosBanners = analyse('I need 3 logos and 2 banners');
  const lbLabels = logosBanners.points.map((p) => p.label);
  assert.deepEqual(lbLabels, ['3 logos', '2 banners'], 'extracts both deliverables without "I need " verb prefix');
  assert.equal(logosBanners.points[0].quote.text, '3 logos');
  assert.equal(logosBanners.points[1].quote.text, '2 banners');
  assert.ok(logosBanners.points.every((p) => p.status === 'confirmed' && verifyQuote(p.quote, logosBanners.text)));

  const sitePages = analyse('a website with 5 pages, a contact form and a blog');
  const spLabels = sitePages.points.filter((p) => p.status === 'confirmed').map((p) => p.label);
  for (const expected of ['a website', '5 pages', 'a contact form', 'a blog']) {
    assert.ok(spLabels.includes(expected), `expected "${expected}" in [${spLabels.join(', ')}]`);
  }
  assert.ok(sitePages.points.every((p) => verifyQuote(p.quote, sitePages.text)));

  // Fallback action-verb quotes strip "I need " / "Please create " cleanly
  const fallback = analyse('I need 3 custom badges and please create a 3D mascot.');
  assert.deepEqual(fallback.points.map((p) => p.label), ['3 custom badges', 'a 3D mascot']);
  assert.ok(fallback.points.every((p) => verifyQuote(p.quote, fallback.text)));
});

test('Round 3: speaker-split WhatsApp/DM chat logs isolate client turns, ignore builder quotes/timestamps, and parse Hinglish ("kal tak", "shayad")', () => {
  const whatsapp =
    '12/05/2026, 10:15 am - Rahul (client): Hi, I need 3 logos and 2 banners plus a website with 5 pages kal tak.\n' +
    '12/05/2026, 10:16 am - Me: Sure! Do you want WordPress? I usually charge around $1,200.\n' +
    '12/05/2026, 10:17 am - Rahul (client): Budget is 1.5 lakh. Shayad a blog baad mein.';

  const r = analyse(whatsapp);
  assert.equal(r.chat.isChatLog, true);
  assert.equal(r.chat.clientTurnCount, 2);
  assert.equal(r.chat.builderTurnCount, 1);

  // WhatsApp date header (12/05/2026) and builder turn (WordPress, $1,200) must NEVER leak into client points
  assert.equal(r.points.some((p) => /12\/05\/2026|wordpress|1,200/i.test(p.label)), false);
  assert.equal(r.contradictions.length, 0);

  // Client items carry speaker = "Rahul" and exact substring offsets into the raw chat log
  for (const p of r.points) {
    assert.equal(p.speaker, 'Rahul');
    assert.ok(verifyQuote(p.quote, whatsapp), `quote "${p.quote.text}" must match exact raw offset`);
  }

  const confirmedLabels = r.points.filter((p) => p.status === 'confirmed').map((p) => p.label);
  for (const req of ['3 logos', '2 banners', 'a website', '5 pages', 'Budget is 1.5 lakh']) {
    assert.ok(confirmedLabels.includes(req), `expected confirmed "${req}"`);
  }

  // Hinglish timing ("kal tak") and tentative/deferred scope ("Shayad a blog baad mein") are Unclear, never Confirmed
  const kal = r.points.find((p) => p.category === 'date' && /kal tak/i.test(p.label));
  assert.ok(kal && kal.status === 'unclear', '"kal tak" is understood as an Unclear relative deadline');
  assert.ok(r.vagueFlags.some((v) => v.canonical === 'kal tak'), '"kal tak" is flagged in vague terms');
  assert.equal(r.decisions.find((d) => d.id === 'deadline').status, 'unclear');

  const shayadBlog = r.points.find((p) => p.label === 'a blog');
  assert.ok(shayadBlog && shayadBlog.status === 'unclear', '"Shayad a blog baad mein" stays Unclear');

  // Business conditional phrases ("Subject to approval", "Depending on budget") also stay Unclear
  const cond = analyse('Subject to approval, add a blog. Depending on budget, build a mobile app.');
  assert.ok(cond.points.length >= 2);
  assert.equal(cond.points.some((p) => p.status === 'confirmed'), false);
});


