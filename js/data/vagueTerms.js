/**
 * F15 + F16 — Vague-term dictionary (Improvement B).
 * Every entry carries: the term, a one-line reason why it is risky,
 * a clarifying question for the client, and a question priority.
 * Target from Round 1 plan: at least 30 terms. Built-in dictionary size is kept in sync with the tests.
 */
export const VAGUE_TERMS = [
  // --- timing (high priority — these cause rework) ---
  { term: 'asap', reason: '"ASAP" is not a date. Two people will read it differently.', question: 'By exactly which date do you need the first version delivered?', priority: 'high' },
  { term: 'as soon as possible', reason: 'No anchor date, so nothing can be scheduled or promised.', question: 'By exactly which date do you need this delivered?', priority: 'high' },
  { term: 'quickly', reason: '"Quickly" sets a speed expectation that was never agreed.', question: 'What is the latest date this can be delivered without causing problems?', priority: 'high' },
  { term: 'soon', reason: '"Soon" could mean today, this week, or next month.', question: 'When exactly do you need this finished?', priority: 'high' },
  { term: 'urgent', reason: 'Urgent to whom? The priority relative to other work is undefined.', question: 'What is the deadline, and what happens if it slips?', priority: 'high' },
  { term: 'immediately', reason: 'Impossible to plan or price without a real date.', question: 'By when, specifically, must this be live?', priority: 'high' },
  { term: 'next week', reason: 'A vague window, not a deadline — and no timezone or start day.', question: 'Which exact date within next week is the deadline?', priority: 'high' },
  { term: 'this week', reason: 'A vague window — could be tomorrow or five days away.', question: 'Which exact date is the deadline?', priority: 'high' },
  { term: 'next month', reason: 'A whole month is not a schedule.', question: 'Which exact date next month is the deadline?', priority: 'high' },

  // --- money (high priority) ---
  { term: 'affordable', reason: '"Affordable" has no number attached to it.', question: 'What budget range should this project stay within?', priority: 'high' },
  { term: 'cheap', reason: '"Cheap" means different amounts to different people.', question: 'What is the maximum budget for this project?', priority: 'high' },
  { term: 'budget-friendly', reason: 'A mood, not a budget — no figure to plan against.', question: 'What is the budget range for this project?', priority: 'high' },
  { term: 'kam budget', reason: '“Kam budget” (a low budget) has no agreed amount or cap.', question: 'What exact amount or maximum cap should the budget stay within?', priority: 'high' },
  { term: 'budget kam hai', reason: '“Budget kam hai” signals a low budget without a number or agreed cap.', question: 'What exact amount or maximum cap should the budget stay within?', priority: 'high' },
  { term: 'low budget', reason: '“Low budget” is relative and does not state a usable amount.', question: 'What exact amount or maximum cap should the budget stay within?', priority: 'high' },
  { term: 'lagbhag', reason: '“Lagbhag” means approximately; confirm the exact amount or scope.', question: 'What exact amount or fixed count should we use instead of an approximation?', priority: 'high' },
  { term: 'takreeban', reason: '“Takreeban” means approximately; confirm the exact amount or scope.', question: 'What exact amount or fixed count should we use instead of an approximation?', priority: 'high' },
  { term: 'aas paas', reason: '“Aas paas” means around; it does not set a fixed amount or limit.', question: 'What exact amount or fixed cap do you mean?', priority: 'high' },

  // --- quality / style (medium) ---
  { term: 'thoda modern', reason: '“Thoda modern” is a subjective style direction without a testable reference.', question: 'Which 2–3 examples show the exact modern style you want?', priority: 'medium' },
  { term: 'thoda simple', reason: '“Thoda simple” does not specify which features or visual choices should be simpler.', question: 'What should be simplified — the visual design, the user steps, or the feature list?', priority: 'medium' },
  { term: 'modern', reason: '"Modern" has no shared definition — minimalist? trendy? tech-styled?', question: 'Can you share 2–3 websites whose look you consider "modern"?', priority: 'medium' },
  { term: 'simple', reason: '"Simple" could mean fewer features or plainer visuals.', question: 'What should feel simple — the number of steps, or the visual style?', priority: 'medium' },
  { term: 'professional', reason: '"Professional" looks different in every industry.', question: 'Which brand or competitor looks "professional" to you?', priority: 'medium' },
  { term: 'user-friendly', reason: 'Not testable as written — no task or user is named.', question: 'What is one thing a first-time visitor must find within 5 seconds?', priority: 'medium' },
  { term: 'easy', reason: '"Easy" for whom — the visitor, the admin, or you?', question: 'Who needs this to be easy, and at which step?', priority: 'medium' },
  { term: 'high-quality', reason: 'No measure of quality is given (visual? copy? performance?).', question: 'What does "high-quality" mean here — pixel-perfect design, testing, copy?', priority: 'medium' },
  { term: 'premium', reason: 'Could mean expensive-looking style or a paid tier.', question: 'Do you mean a premium look, or a paid product tier?', priority: 'medium' },
  { term: 'engaging', reason: 'No metric — engaging how, and for whom?', question: 'What should visitors do after arriving — buy, sign up, call?', priority: 'medium' },
  { term: 'interactive', reason: 'Scope risk — could mean hovers, quizzes, or full web apps.', question: 'Which specific interactions do you have in mind?', priority: 'medium' },
  { term: 'dynamic', reason: 'Could mean animated, or data-driven, or both.', question: 'Do you mean animation, or content that updates automatically?', priority: 'medium' },
  { term: 'scalable', reason: 'Engineering word with no target attached.', question: 'How many users, products, or pages should it handle a year from now?', priority: 'medium' },
  { term: 'fast', reason: 'Fast to load, fast to build, or fast to ship? Three different jobs.', question: 'Do you mean fast to load, or fast to launch?', priority: 'medium' },
  { term: 'some', reason: 'Quantity is undefined ("some pages", "some features").', question: 'How many exactly?', priority: 'medium' },
  { term: 'few', reason: 'A count that was never given.', question: 'How many exactly?', priority: 'medium' },
  { term: 'various', reason: 'Open-ended — hides the real scope.', question: 'Please list each item you mean by "various".', priority: 'medium' },
  { term: 'etc', reason: '"Etc." silently adds undefined items to the scope.', question: 'What else is included? Please list everything.', priority: 'medium' },

  // --- look & feel (low priority) ---
  { term: 'clean', reason: '"Clean" could mean lots of whitespace, or no decoration, or corporate.', question: 'Which brand’s "clean" style do you like?', priority: 'low' },
  { term: 'fresh', reason: 'A trend word with no reference point.', question: 'Can you share an example of "fresh" you like?', priority: 'low' },
  { term: 'sleek', reason: 'Pure buzzword — no testable visual criteria.', question: 'Which site looks "sleek" to you?', priority: 'low' },
  { term: 'beautiful', reason: 'Beauty is subjective and will be judged differently by each stakeholder.', question: 'Can you share 2–3 references you find beautiful?', priority: 'low' },
  { term: 'stunning', reason: 'Sets a wow-factor expectation with no definition.', question: 'What specifically should feel "stunning"?', priority: 'low' },
  { term: 'visually appealing', reason: 'Appealing to which audience?', question: 'Who is the audience, and what style do they respond to?', priority: 'low' },
  { term: 'best', reason: 'A superlative with no benchmark or criterion.', question: 'Best compared to what, and on which measure?', priority: 'low' },
  { term: 'great', reason: 'Praise, not a requirement — nothing to build against.', question: 'What would make this "great" for you?', priority: 'low' },
  { term: 'nice', reason: 'Too soft to act on — no design or scope direction.', question: 'What would you change to make it "nice"?', priority: 'low' },
  { term: 'intuitive', reason: 'Everyone navigates differently — no task is named.', question: 'Which existing site feels intuitive to you?', priority: 'low' },
  { term: 'flexible', reason: 'Could mean easy to edit, or easy to extend, or responsive.', question: 'What should be easy to change later — content, layout, features?', priority: 'low' },
  { term: 'robust', reason: 'No reliability target is stated.', question: 'What must never break, and under what load?', priority: 'low' },
  { term: 'seamless', reason: 'Buzzword — which flow must feel "seamless"?', question: 'Which user flow must feel seamless, end to end?', priority: 'low' },
  { term: 'standard', reason: 'Standard per which platform or convention?', question: 'Standard how — standard sitemap, standard layout?', priority: 'low' },
  { term: 'appropriate', reason: 'Appropriate for whom?', question: 'Appropriate for which audience or situation?', priority: 'low' },
  { term: 'suitable', reason: 'Suitable for what purpose is not stated.', question: 'What is the main job this must do?', priority: 'low' },
  { term: 'maybe', reason: 'Tentative wording — the requirement may not exist.', question: 'Is this in scope, or not? A yes/no settles it.', priority: 'low' },

  // --- Hinglish / code-switched timing, budget & scope terms (Round 3) ---
  { term: 'kal tak', reason: '"Kal tak" ("by tomorrow") has no calendar date or timezone attached.', question: 'Which exact calendar date and time do you mean by "kal tak"?', priority: 'high' },
  { term: 'parso tak', reason: '"Parso tak" ("by day after tomorrow") is relative and unanchored.', question: 'Which exact calendar date is the deadline?', priority: 'high' },
  { term: 'agle hafte', reason: '"Agle hafte" ("next week") is a vague window, not a date.', question: 'Which exact calendar date next week is the deadline?', priority: 'high' },
  { term: 'jaldi', reason: '"Jaldi" ("quickly") sets an unagreed speed expectation with no date.', question: 'By which exact calendar date must this be delivered?', priority: 'high' },
  { term: 'fatafat', reason: '"Fatafat" ("right away") is urgency wording, not a schedule.', question: 'What is the exact target delivery date?', priority: 'high' },
  { term: 'sasta', reason: '"Sasta" ("cheap / low-cost") has no budget figure attached.', question: 'What is the exact budget or maximum cap for this project?', priority: 'high' },
  { term: 'thoda', reason: '"Thoda" ("a bit / somewhat") leaves the exact quantity or change undefined.', question: 'Can you specify the exact scope or limit you mean by "thoda"?', priority: 'medium' },
  { term: 'shayad', reason: '"Shayad" ("maybe") is tentative — unclear whether this belongs in v1 scope.', question: 'Is this item required in v1 scope, or out of scope for now?', priority: 'low' },
  { term: 'baad mein', reason: '“Baad mein” means later and does not confirm inclusion in the current release.', question: 'Is this required in the current release, or should it be listed as future scope?', priority: 'medium' },
  { term: 'dekh lenge', reason: '“Dekh lenge” postpones a decision; the scope or owner is not settled.', question: 'Can we decide now whether this is included and who owns the decision?', priority: 'medium' },
  { term: 'jaldi se', reason: '“Jaldi se” is urgency wording without a calendar deadline.', question: 'What exact calendar date and time is the delivery deadline?', priority: 'high' },
  { term: 'foran', reason: '“Foran” means immediately but does not provide a schedulable deadline.', question: 'What exact calendar date and time is the delivery deadline?', priority: 'high' },
  { term: 'aage chalke', reason: '“Aage chalke” means later on and does not confirm current-release scope.', question: 'Is this in the current release, or should it be scheduled for later?', priority: 'medium' },
];

const CACHE = new Map();
const CUSTOM_CACHE = new Map();

function termRegex(term) {
  if (!CACHE.has(term)) {
    const body = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    CACHE.set(term, new RegExp(`\\b${body}\\b`, 'gi'));
  }
  return CACHE.get(term);
}

function customTermRegex(term) {
  if (!CUSTOM_CACHE.has(term)) {
    const body = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    CUSTOM_CACHE.set(term, new RegExp(body, 'giu'));
  }
  return CUSTOM_CACHE.get(term);
}

function previousCodePoint(text, index) {
  if (index <= 0) return '';
  let start = index - 1;
  const code = text.charCodeAt(start);
  if (code >= 0xDC00 && code <= 0xDFFF && start > 0) start--;
  return text.slice(start, index);
}

function nextCodePoint(text, index) {
  if (index >= text.length) return '';
  const code = text.codePointAt(index);
  return String.fromCodePoint(code);
}

function isLetterNumberOrUnderscore(value) {
  return Boolean(value) && /^[\p{L}\p{N}_]$/u.test(value);
}

/**
 * F15 — flag every vague term occurrence in the text.
 * Returns [{ term, reason, question, priority, start, end, quote }].
 * Offsets are exact positions in the input string (verified later like any quote).
 */
export function findVague(text, customTerms = []) {
  const flags = [];
  const taken = [];
  for (const entry of VAGUE_TERMS) {
    const re = termRegex(entry.term);
    let m;
    while ((m = re.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      // Skip overlaps (e.g. "as soon as possible" already covers inner matches)
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      taken.push([start, end]);
      flags.push({
        term: m[0],
        canonical: entry.term,
        reason: entry.reason,
        question: entry.question,
        priority: entry.priority,
        start,
        end,
        quote: text.slice(start, end),
      });
    }
  }

  // Studio-authored literal terms use Unicode-aware word boundaries and never
  // become executable regular expressions. Built-in terms win on overlaps.
  if (Array.isArray(customTerms)) {
    for (const entry of customTerms) {
      const term = typeof entry?.term === 'string' ? entry.term.trim().replace(/\s+/g, ' ') : '';
      if (!term || term.length > 48) continue;
      const re = customTermRegex(term);
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        if (isLetterNumberOrUnderscore(previousCodePoint(text, start))
          || isLetterNumberOrUnderscore(nextCodePoint(text, end))) continue;
        if (taken.some(([s, e]) => start < e && end > s)) continue;
        taken.push([start, end]);
        flags.push({
          term: m[0],
          canonical: term.toLocaleLowerCase(),
          reason: entry.reason,
          question: entry.question,
          priority: entry.priority || 'high',
          source: 'playbook',
          start,
          end,
          quote: text.slice(start, end),
        });
        if (m[0].length === 0) re.lastIndex++;
      }
    }
  }

  flags.sort((a, b) => a.start - b.start);
  return flags;
}
