/**
 * Keyword lexicons for the extraction stage (F7–F11, F27).
 * Static, team-authored data — the only data source besides the pasted text.
 */

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Build a case-insensitive word-boundary regex from a phrase list (longest first). */
export function phraseRegex(phrases) {
  const body = phrases.map(esc).sort((a, b) => b.length - a.length).join('|');
  return new RegExp(`\\b(?:${body})\\b`, 'i');
}

/**
 * Leftmost matching can pick a short noun inside a longer one
 * ("page" inside "5-page website"). This returns the LONGEST phrase match
 * in the text (ties → leftmost), e.g. "website" over "page".
 */
export function longestPhraseMatch(text, re) {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  let best = null;
  let m;
  while ((m = g.exec(text)) !== null) {
    if (!best || m[0].length > best.match.length) {
      best = { match: m[0], index: m.index };
    }
    if (m[0].length === 0) g.lastIndex += 1;
  }
  return best;
}

/** Nouns that usually name a deliverable (F7). */
export const DELIVERABLE_NOUNS = [
  'website', 'web site', 'web app', 'landing page', 'web page', 'page', 'pages',
  'logo', 'mobile app', 'app', 'application', 'dashboard', 'admin panel',
  'online store', 'e-commerce store', 'ecommerce store', 'store', 'shop', 'blog',
  'portfolio', 'brochure', 'flyer', 'poster', 'banner', 'newsletter',
  'contact form', 'form', 'checkout', 'payment gateway', 'api',
  'prototype', 'wireframe', 'mockup', 'video', 'brand kit', 'brand identity',
  'style guide', 'social media kit', 'shopify store', 'wordpress site',
  'booking system', 'catalog', 'menu', 'gallery', 'search', 'cart', 'wishlist',
  'reviews', 'chat', 'notification', 'email template', 'content', 'copy',
  'pitch deck', 'presentation', 'portal', 'crm', 'plugin', 'extension',
  'chatbot', 'icon set', 'packaging',
];

/** Platforms / stacks mentioned as constraints (F9). */
export const PLATFORM_WORDS = [
  'wordpress', 'shopify', 'wix', 'squarespace', 'react', 'next.js', 'vue',
  'angular', 'node', 'python', 'php', 'laravel', 'ios', 'android', 'flutter',
  'pwa', 'responsive', 'desktop', 'mobile', 'browser', 'chrome', 'safari',
  'cms', 'stripe', 'paypal', 'webflow', 'static site', 'single page',
];

/** Responsibility verbs and roles (F11). */
export const RESPONSIBILITY_VERBS = [
  'provide', 'supply', 'write', 'create', 'source', 'approve', 'own', 'host',
  'buy', 'pay', 'manage', 'handle', 'deliver', 'send', 'record', 'choose',
];
export const ROLE_WORDS = [
  'client', 'you', 'we', 'i', 'our team', 'the team', 'customer',
  'writer', 'content writer', 'designer', 'developer', 'agency', 'they',
];
export const RESPONSIBILITY_OBJECTS = [
  'content', 'images', 'photos', 'picture', 'copy', 'text', 'logo', 'hosting',
  'domain', 'domain name', 'budget', 'assets', 'brand', 'product photos',
];

/** Full-clause Definition-of-Done / acceptance criteria matcher (F27). */
export const DONE_SENTENCE_REGEX =
  /\b(?:(?:the\s+)?(?:project|site|website|app|work|system|build|design)\s+is\s+)?(?:done|finished|complete|completed|approved)\s+when\s+[^.!?\n;]{3,160}|\b(?:acceptance\s+criteria|definition\s+of\s+done|criteria\s+for\s+approval)\s*[:\-]\s*[^.!?\n;]{3,160}/gi;

/** Definition-of-done signals (F27). */
export const DONE_REGEX =
  /\b(?:done when|finished when|complete when|completed when|acceptance criteria|sign[\s-]?off|signoff|approved when|definition of done|looks good to|criteria for approval)\b/i;

/** Conditional / tentative wording → always Unclear (conservative classify). */
export const CONDITIONAL_REGEX =
  /\b(?:if|unless|maybe|might|could(?!\s+you\b)|perhaps|possibly|probably|potentially|either|tbd|not\s+sure|unsure|tentative(?:ly)?|hopefully|ideally|kind\s+of|sort\s+of|optional(?:ly)?|nice[\s-]to[\s-]have|wondering\s+(?:if|whether)|thinking\s+(?:of|about)|considering)\b/i;

/** Deferred / Phase-2 wording → not confirmed for v1 scope. */
export const DEFERRED_SCOPE_REGEX =
  /\b(?:later|eventual(?:ly)?|(?:in|for)\s+(?:phase\s*[2-9]|v[2-9]|version\s*[2-9]|the\s+future)|down\s+the\s+(?:line|road))\b/i;

/** Leading subordinate conditional opener before a comma ("If possible, add a blog."). */
export const SENTENCE_CONDITIONAL_PREFIX_RE =
  /^\s*(?:(?:and|also|plus|or|but)\s+)?(?:if\b[^,.;!?]{0,50}|unless\b[^,.;!?]{0,50}|in\s+case\b[^,.;!?]{0,50}|maybe|perhaps|possibly|ideally|hopefully|optionally|tentatively|potentially)\s*,/i;

/** Approximate or range page/screen counts ("around 6 pages", "5-7 pages", "4 or 5 screens") → Unclear. */
export const HEDGED_COUNT_REGEX =
  /\b(?:(?:around|about|roughly|approx(?:imately|\.)?|circa|ballpark|at\s+least|up\s+to)\s+\d+|\d+\s*(?:to|or|–|—|-)\s*\d+)[\s-]*(?:pages?|screens?|sections?|slides?|views?)\b/i;

/** Semi-explicit timing that still cannot be scheduled (F10). */
export const RELATIVE_TIME_REGEX =
  /\b(?:next|this)\s+(?:week|month)\b|\bin\s+\d+\s*(?:days?|weeks?|months?)\b|\b(?:day\s+after\s+tomorrow|end\s+of\s+(?:the\s+)?(?:week|month))\b/gi;

/** Bare weekday mentions without an explicit calendar date → always Unclear (F10). */
export const WEEKDAY_REGEX =
  /\b(?:(?:by|before|until|on|this|next)\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;

/** Explicit urgency wording with no date attached (F10). */
export const URGENCY_REGEX =
  /\b(?:asap|as\s+soon\s+as\s+possible|soon|quickly|urgent(?:ly)?|immediately|right\s+away|no\s+fixed\s+deadline|in\s+a\s+hurry|fast\s+track)\b/gi;

const CUR_PRE = '(?:[$₹€£]|\\b(?:Rs\\.?|INR|USD|EUR|GBP)\\s*)';
const CUR_SUF = '(?:\\s*(?:USD|INR|EUR|GBP|Rs\\.?|dollars?|rupees?|lakhs?|lacs?|crores?|cr\\b|k\\b|m\\b|million\\b))';
const BUDGET_MOD =
  '(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|near|nearly|close\\s+to|under|within|below|up\\s+to|no\\s+more\\s+than|capped\\s+at|maximum|max|at\\s+least|minimum|min|starting\\s+(?:at|from)|upwards\\s+of|more\\s+than|over|between)';
const TRAIL_MOD =
  '(?:,?\\s*(?:max(?:imum)?|min(?:imum)?|only|flat|fixed|plus|\\+|maybe\\s+more|maybe\\s+less|or\\s+more|or\\s+less|or\\s+so|or\\s+higher|or\\s+lower|give\\s+or\\s+take))?';

/**
 * Hedged, approximate, open-ended, or undecided range/alternative budget cues → always Unclear (F9).
 * Requires "about/around/..." to modify a number or follow a budget keyword inside the same sentence,
 * so capitalised page names like "About" in an earlier sentence never cause false positives.
 */
export const HEDGED_BUDGET_REGEX = new RegExp(
  [
    `\\b(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|near|nearly|close\\s+to|at\\s+least|minimum|min|starting\\s+(?:at|from)|upwards\\s+of|more\\s+than|over)\\s+~?\\s*${CUR_PRE}?\\s*\\d`,
    `\\b(?:budget|price|pricing|cost|fee|quote)\\s*(?:is|of|:)?\\s*(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|flexible|open|negotiable|tbd|not\\s+sure|unsure)\\b`,
    `\\b(?:flexible|open|negotiable|ballpark|rough|approximate|tentative)\\s+(?:budget|price|pricing|cost|estimate)\\b`,
    `~\\s*${CUR_PRE}?\\s*\\d`,
    `\\b\\d[\\d,]*\\s*(?:\\+|-?ish\\b)`,
    `\\b\\d[\\d,]*${CUR_SUF}?\\s+plus\\b`,
    `\\b(?:maybe\\s+more|maybe\\s+less|or\\s+more|or\\s+less|or\\s+so|or\\s+higher|or\\s+lower|give\\s+or\\s+take|somewhere\\s+(?:around|near|in\\s+the\\s+range\\s+of)|flexible|negotiable|tbd|not\\s+sure|unsure)\\b`,
    `${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?\\s*(?:or|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*`,
    `\\bbetween\\s+${CUR_PRE}?\\s*\\d[\\d,]*${CUR_SUF}?\\s+and\\s+${CUR_PRE}?\\s*\\d[\\d,]*`,
  ].join('|'),
  'i'
);

/** Non-numeric open/flexible budget statements ("Budget flexible", "Budget is open"). */
export const OPEN_BUDGET_PATTERN =
  /\b(?:budget|price|pricing|cost)\s*(?:is|:)?\s*(?:flexible|open|negotiable|tbd|to\s+be\s+decided|up\s+for\s+discussion)\b|\b(?:flexible|open|negotiable)\s+(?:budget|pricing)\b/gi;

const NON_MONEY_UNIT_AFTER =
  '(?!\\s*(?:working\\s+|business\\s+)?(?:days?|weeks?|months?|years?|hours?|hrs?|minutes?|mins?|seconds?|secs?|pages?|screens?|sections?|slides?|views?|revisions?|rounds?|users?|members?|items?|products?|photos?|images?|words?|%\\b|percent\\b))';

/** Money / budget patterns (F9) — evaluated at sentence level; longest span wins. */
export const MONEY_PATTERNS = [
  new RegExp(
    `\\b(?:budget|price|pricing|cost|charge|fee|quote)\\s*(?:is|of|:)?\\s*(?:${BUDGET_MOD}\\s+)?~?\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?(?:\\s*(?:or|and|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?)?${TRAIL_MOD}${NON_MONEY_UNIT_AFTER}`,
    'gi'
  ),
  new RegExp(
    `\\b${BUDGET_MOD}\\s+~?\\s*(?:${CUR_PRE}\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?|\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}|\\d{2,}[\\d,]*(?:\\.\\d{1,2})?)(?:\\s*(?:or|and|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?)?${TRAIL_MOD}${NON_MONEY_UNIT_AFTER}`,
    'gi'
  ),
  new RegExp(
    `~?\\s*${CUR_PRE}\\s*\\d[\\d,]*(?:\\.\\d{1,2})?(?:-?ish)?${CUR_SUF}?(?:\\s*(?:or|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?)?${TRAIL_MOD}`,
    'gi'
  ),
  new RegExp(
    `\\b\\d[\\d,]*(?:\\.\\d{1,2})?(?:\\s*(?:or|to|–|—|-)\\s*\\d[\\d,]*(?:\\.\\d{1,2})?)?${CUR_SUF}${TRAIL_MOD}`,
    'gi'
  ),
  new RegExp(
    `\\b\\d{2,}[\\d,]*(?:\\.\\d{1,2})?\\s*(?:\\+|\\s+(?:plus|or\\s+more|or\\s+less|or\\s+so|give\\s+or\\s+take))\\b${NON_MONEY_UNIT_AFTER}`,
    'gi'
  ),
];

/** Dates: explicit calendar formats only (F10). Bare weekdays are handled via WEEKDAY_REGEX as Unclear. */
export const DATE_PATTERNS = [
  // 15 January 2027 / 15 Jan 2027 / January 15, 2027
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s+\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{2,4})?)\b/gi,
  // ISO: 2026-01-10
  /\b\d{4}-\d{2}-\d{2}\b/g,
  // Slash/dash: 12/05/2026 or 12-05-2026
  /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g,
];

/** Deliverable action verbs (F7). */
export const ACTION_VERBS =
  /\b(?:build|create|design|develop|make|produce|deliver|set\s?up|need|want|require|launch|redesign|write|record)\b/i;

/** Feature intent verbs (F8). */
export const FEATURE_VERBS =
  /\b(?:must|should|needs?\s+to|have\s+to|has\s+to|include[sd]?|support[sd]?|allow[sd]?|come\s+with|feature[sd]?|let\s+users|able\s+to)\b/i;

export const DELIVERABLE_NOUN_RE = phraseRegex(DELIVERABLE_NOUNS);
export const PLATFORM_RE = phraseRegex(PLATFORM_WORDS);
export const ROLE_RE = phraseRegex(ROLE_WORDS);
export const RESPONSIBILITY_VERB_RE = phraseRegex(RESPONSIBILITY_VERBS);
export const RESPONSIBILITY_OBJECT_RE = phraseRegex(RESPONSIBILITY_OBJECTS);
