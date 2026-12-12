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

/** Nouns that usually name a deliverable (F7) — singular + plural forms. */
export const DELIVERABLE_NOUNS = [
  'website', 'websites', 'web site', 'web sites', 'web app', 'web apps',
  'landing page', 'landing pages', 'web page', 'web pages',
  'home page', 'home pages', 'about page', 'about pages', 'contact page', 'contact pages',
  'services page', 'service page', 'pricing page', 'product page', 'checkout page', 'page', 'pages',
  'screen', 'screens', 'slide', 'slides',
  'logo', 'logos', 'mobile app', 'mobile apps', 'app', 'apps',
  'application', 'applications', 'dashboard', 'dashboards', 'admin panel', 'admin panels',
  'online store', 'online stores', 'e-commerce store', 'e-commerce stores',
  'ecommerce store', 'ecommerce stores', 'store', 'stores', 'shop', 'shops',
  'blog', 'blogs', 'blog post', 'blog posts', 'article', 'articles',
  'portfolio site', 'portfolio sites', 'portfolio', 'portfolios',
  'brochure', 'brochures', 'business card', 'business cards', 'flyer', 'flyers', 'poster', 'posters',
  'banner', 'banners', 'newsletter', 'newsletters',
  'contact form', 'contact forms', 'booking form', 'booking forms', 'form', 'forms',
  'checkout', 'payment gateway', 'api',
  'prototype', 'prototypes', 'wireframe', 'wireframes', 'mockup', 'mockups',
  'video', 'videos', 'reel', 'reels', 'brand kit', 'brand kits', 'brand identity',
  'style guide', 'style guides', 'social media kit', 'social media kits',
  'social post', 'social posts', 'shopify store', 'wordpress site',
  'booking system', 'booking systems', 'catalog', 'menu', 'menus',
  'gallery', 'galleries', 'search', 'cart', 'wishlist',
  'reviews', 'chat', 'notification', 'email template', 'email templates',
  'content', 'copy', 'pitch deck', 'pitch decks', 'presentation', 'presentations',
  'portal', 'portals', 'crm', 'plugin', 'plugins', 'extension', 'extensions',
  'chatbot', 'chatbots', 'icon set', 'icon sets', 'icon', 'icons',
  'illustration', 'illustrations', 'animation', 'animations', 'chart', 'charts',
  'packaging',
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

/** Common Hinglish supply handoffs; these are responsibilities, not deliverables. */
export const HINGLISH_CONTENT_HANDOFF_RE =
  /\b(?:(?:content|copy|text|images?|photos?|assets?)\s+(?:hum|ham)(?:\s+log)?\s+(?:denge|dunga|dungi|dega|degi|(?:provide|supply)\s+kar(?:enge|unga|ungi|ega|egi))|(?:hum|ham)(?:\s+log)?\s+(?:content|copy|text|images?|photos?|assets?)\s+(?:denge|dunga|dungi|dega|degi|(?:provide|supply)\s+kar(?:enge|unga|ungi|ega|egi)))\b/i;

/** Full-clause Definition-of-Done / acceptance criteria matcher (F27). */
export const DONE_SENTENCE_REGEX =
  /\b(?:(?:the\s+)?(?:project|site|website|app|work|system|build|design)\s+is\s+)?(?:done|finished|complete|completed|approved)\s+when\s+[^.!?\n;]{3,160}|\b(?:acceptance\s+criteria|definition\s+of\s+done|criteria\s+for\s+approval)\s*[:\-]\s*[^.!?\n;]{3,160}/gi;

/** Definition-of-done signals (F27). */
export const DONE_REGEX =
  /\b(?:done when|finished when|complete when|completed when|acceptance criteria|sign[\s-]?off|signoff|approved when|definition of done|looks good to|criteria for approval)\b/i;

/** Explicitly excluded scope is not a requested deliverable/feature. */
export const OUT_OF_SCOPE_REGEX =
  /\b(?:out\s+of\s+scope|not\s+in\s+scope|not\s+included|excluded\s+from\s+(?:the\s+)?(?:scope|project|v\d+)|exclude(?:d)?\s+from\s+(?:the\s+)?(?:scope|project|v\d+)|no\s+need\s+for|not\s+required\s+for\s+(?:v\d+|this\s+project)|(?:do\s+not|don't)\s+(?:build|include|deliver|create))\b/i;

/** Conditional / tentative wording (English + Hinglish) → always Unclear (conservative classify). */
export const CONDITIONAL_REGEX =
  /\b(?:if|unless|maybe|might|could(?!\s+you\b)|perhaps|possibly|probably|potentially|either|tbd|to\s+be\s+confirmed|to\s+be\s+decided|not\s+sure|unsure|tentative(?:ly)?|hopefully|ideally|kind\s+of|sort\s+of|optional(?:ly)?|nice[\s-]to[\s-]have|wondering\s+(?:if|whether)|thinking\s+(?:of|about)|considering|subject\s+to|pending|depending\s+on|contingent\s+(?:on|upon)|assuming|provided\s+that|up\s+in\s+the\s+air|on\s+the\s+fence|shayad|ho\s+sake\s+toh?|agar|pakka\s+nahi|confirm\s+nahi|dekh\s+lenge|soch\s+rahe|(?:thoda|thodi|thode|thora|thori)\s+(?:modern|simple|professional|premium|clean|better|stylish|sasta)|budget\s+(?:kam|low|tight|limited)\s+(?:hai|is)?|(?:kam|low|tight|limited)\s+budget)\b/i;

/** Deferred / Phase-2 wording (English + Hinglish) → not confirmed for v1 scope. */
export const DEFERRED_SCOPE_REGEX =
  /\b(?:later|eventual(?:ly)?|(?:in|for)\s+(?:phase\s*[2-9]|v[2-9]|version\s*[2-9]|the\s+future)|down\s+the\s+(?:line|road)|baad\s+(?:mein|me)|aage\s+chalke)\b/i;

/** Leading subordinate conditional opener before a comma ("If possible, add a blog.", "Subject to approval, add a blog."). */
export const SENTENCE_CONDITIONAL_PREFIX_RE =
  /^\s*(?:(?:and|also|plus|or|but|aur)\s+)?(?:if\b[^,.;!?]{0,50}|unless\b[^,.;!?]{0,50}|in\s+case\b[^,.;!?]{0,50}|subject\s+to\b[^,.;!?]{0,50}|depending\s+on\b[^,.;!?]{0,50}|pending\b[^,.;!?]{0,50}|assuming\b[^,.;!?]{0,50}|agar\b[^,.;!?]{0,50}|ho\s+sake\s+toh?|maybe|perhaps|possibly|ideally|hopefully|optionally|tentatively|potentially|shayad)\s*,/i;

/** Approximate or range page/screen counts ("around 6 pages", "5-7 pages", "lagbhag 5 pages") → Unclear. */
export const HEDGED_COUNT_REGEX =
  /\b(?:(?:around|about|roughly|approx(?:imately|\.)?|circa|ballpark|lagbhag|takreeban|at\s+least|kam\s+se\s+kam|up\s+to)\s+\d+|\d+\s*(?:to|or|–|—|-)\s*\d+)[\s-]*(?:pages?|screens?|sections?|slides?|views?)\b/i;

/** Semi-explicit timing (English + Hinglish) that still cannot be scheduled without a calendar date (F10). */
export const RELATIVE_TIME_REGEX =
  /\b(?:next|this)\s+(?:week|month)\b|\bin\s+\d+\s*(?:days?|weeks?|months?)\b|\b(?:day\s+after\s+tomorrow|end\s+of\s+(?:the\s+)?(?:week|month))\b|\b(?:aaj|kal|parso|parson)(?:\s+(?:sham|shaam|subah|raat|dopahar))?\s+tak\b|\b(?:parso|parson)\b|\b(?:agle|agla|agli|is|iss)\s+(?:hafte|hafta|mahine|mahina)\b|\b(?:kal|aaj)(?:\s+(?:sham|shaam|subah|raat|dopahar))?\b|\b\d+\s*(?:din|hafte|mahine)\s+(?:mein|me|ke\s+andar)\b/gi;

/** Bare weekday mentions without an explicit calendar date → always Unclear (F10). */
export const WEEKDAY_REGEX =
  /\b(?:(?:by|before|until|on|this|next)\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi;

/** Explicit urgency wording with no date attached (English + Hinglish, F10). */
export const URGENCY_REGEX =
  /\b(?:asap|as\s+soon\s+as\s+possible|soon|quickly|urgent(?:ly)?|immediately|right\s+away|no\s+fixed\s+deadline|in\s+a\s+hurry|fast\s+track|jaldi(?:\s+se)?|fatafat|turant|foran|abhi\s+ke\s+abhi)\b/gi;

const CUR_PRE = '(?:[$₹€£]|\\b(?:Rs\\.?|INR|USD|EUR|GBP)\\s*)';
const CUR_SUF = '(?:(?:\\s*(?:USD|INR|EUR|GBP|Rs\\.?|dollars?|rupees?|hazaar|hazar|lakhs?|lacs?|crores?|cr\\b|k\\b|m\\b|million\\b))(?:\\s*(?:INR|USD|EUR|GBP|Rs\\.?))?)';
const BUDGET_MOD =
  '(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|lagbhag|takreeban|(?:ke\\s+)?aas\\s*paas|near|nearly|close\\s+to|under|within|below|up\\s+to|no\\s+more\\s+than|capped\\s+at|maximum|max|zyada\\s+se\\s+zyada|at\\s+least|kam\\s+se\\s+kam|minimum|min|starting\\s+(?:at|from)|upwards\\s+of|more\\s+than|over|between)';
const TRAIL_MOD =
  '(?:,?\\s*(?:max(?:imum)?|min(?:imum)?|only|flat|fixed|plus|\\+|(?:ke\\s+)?aas\\s*paas|maybe\\s+more|maybe\\s+less|or\\s+more|or\\s+less|or\\s+so|or\\s+higher|or\\s+lower|give\\s+or\\s+take))?';

/**
 * Hedged, approximate, open-ended, or undecided range/alternative budget cues → always Unclear (F9).
 * Requires "about/around/..." to modify a number or follow a budget keyword inside the same sentence,
 * so capitalised page names like "About" in an earlier sentence never cause false positives.
 */
export const HEDGED_BUDGET_REGEX = new RegExp(
  [
    `\\b(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|lagbhag|takreeban|near|nearly|close\\s+to|at\\s+least|kam\\s+se\\s+kam|minimum|min|starting\\s+(?:at|from)|upwards\\s+of|more\\s+than|over)\\s+~?\\s*${CUR_PRE}?\\s*\\d`,
    `\\b(?:budget|price|pricing|cost|fee|quote)\\s*(?:is|of|hai|:)?\\s*(?:around|about|roughly|approx(?:imately|\\.)?|circa|ballpark|lagbhag|takreeban|thoda\\s+flexible|flexible|open|negotiable|kam|low|tight|limited|tbd|not\\s+sure|unsure)\\b`,
    `\\b(?:flexible|open|negotiable|ballpark|rough|approximate|tentative|sasta|kam|low|tight|limited)\\s+(?:budget|price|pricing|cost|estimate)\\b`,
    `~\\s*${CUR_PRE}?\\s*\\d`,
    `\\b\\d[\\d,]*\\s*(?:\\+|-?ish\\b)`,
    `\\b\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?\\s+(?:plus|(?:ke\\s+)?aas\\s*paas)\\b`,
    `\\b(?:maybe\\s+more|maybe\\s+less|or\\s+more|or\\s+less|or\\s+so|or\\s+higher|or\\s+lower|give\\s+or\\s+take|somewhere\\s+(?:around|near|in\\s+the\\s+range\\s+of)|(?:ke\\s+)?aas\\s*paas|flexible|negotiable|tbd|not\\s+sure|unsure)\\b`,
    `${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?\\s*(?:or|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*`,
    `\\bbetween\\s+${CUR_PRE}?\\s*\\d[\\d,]*${CUR_SUF}?\\s+and\\s+${CUR_PRE}?\\s*\\d[\\d,]*`,
  ].join('|'),
  'i'
);

/** Non-numeric open/flexible budget statements ("Budget flexible", "Budget thoda flexible hai"). */
export const OPEN_BUDGET_PATTERN =
  /\b(?:budget|price|pricing|cost)\s*(?:is|hai|:)?\s*(?:thoda\s+)?(?:flexible|open|negotiable|sasta|kam|low|tight|limited|tbd|to\s+be\s+decided|up\s+for\s+discussion)(?:\s+(?:hai|is))?\b|\b(?:flexible|open|negotiable|sasta|kam|low|tight|limited)\s+(?:budget|pricing)\b/gi;

const NON_MONEY_UNIT_AFTER =
  '(?!\\s*(?:working\\s+|business\\s+)?(?:days?|weeks?|months?|years?|hours?|hrs?|minutes?|mins?|seconds?|secs?|pages?|screens?|sections?|slides?|views?|revisions?|rounds?|users?|members?|items?|products?|photos?|images?|words?|%\\b|percent\\b))';

/** Money / budget patterns (F9) — evaluated at sentence level; longest span wins. */
export const MONEY_PATTERNS = [
  new RegExp(
    `\\b(?:budget|price|pricing|cost|charge|fee|quote)\\s*(?:is|of|hai|:)?\\s*(?:${BUDGET_MOD}\\s+)?~?\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?(?:\\s*(?:or|and|to|–|—|-)\\s*${CUR_PRE}?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?${CUR_SUF}?)?${TRAIL_MOD}${NON_MONEY_UNIT_AFTER}`,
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

/** Deliverable action verbs (English + Hinglish, F7). */
export const ACTION_VERBS =
  /\b(?:build|create|design|develop|make|produce|deliver|set\s?up|need|want|require|launch|redesign|write|record|chahiye|banwana|banana)\b/i;

/** Feature intent verbs (F8). */
export const FEATURE_VERBS =
  /\b(?:must|should|needs?\s+to|have\s+to|has\s+to|include[sd]?|support[sd]?|allow[sd]?|come\s+with|feature[sd]?|let\s+users|able\s+to)\b/i;

export const DELIVERABLE_NOUN_RE = phraseRegex(DELIVERABLE_NOUNS);
export const PLATFORM_RE = phraseRegex(PLATFORM_WORDS);
export const ROLE_RE = phraseRegex(ROLE_WORDS);
export const RESPONSIBILITY_VERB_RE = phraseRegex(RESPONSIBILITY_VERBS);
export const RESPONSIBILITY_OBJECT_RE = phraseRegex(RESPONSIBILITY_OBJECTS);
