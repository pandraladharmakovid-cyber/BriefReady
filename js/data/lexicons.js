/**
 * Keyword lexicons for the extraction stage (F7–F11).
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
  'website', 'web site', 'landing page', 'web page', 'page', 'pages',
  'logo', 'mobile app', 'app', 'application', 'dashboard', 'admin panel',
  'online store', 'e-commerce store', 'ecommerce store', 'store', 'shop', 'blog',
  'portfolio', 'brochure', 'flyer', 'poster', 'banner', 'newsletter',
  'contact form', 'form', 'checkout', 'payment gateway', 'api',
  'prototype', 'wireframe', 'mockup', 'video', 'brand kit', 'brand identity',
  'style guide', 'social media kit', 'shopify store', 'wordpress site',
  'booking system', 'catalog', 'menu', 'gallery', 'search', 'cart', 'wishlist',
  'reviews', 'chat', 'notification', 'email template', 'content', 'copy',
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

/** Definition-of-done signals (F27). */
export const DONE_REGEX =
  /\b(?:done when|finished when|complete when|acceptance criteria|sign[\s-]?off|signoff|approved when|definition of done|looks good to|criteria for approval)\b/i;

/** Conditional / tentative wording → always Unclear (conservative classify). */
export const CONDITIONAL_REGEX =
  /\b(?:if|maybe|might|perhaps|possibly|either|tbd|not\s+sure|tentative|hopefully|kind\s+of|sort\s+of)\b/i;

/** Semi-explicit timing that still cannot be scheduled (F10). */
export const RELATIVE_TIME_REGEX =
  /\b(?:next|this)\s+(?:week|month)\b|\bin\s+\d+\s*(?:days?|weeks?|months?)\b|\b(?:day\s+after\s+tomorrow|end\s+of\s+(?:the\s+)?(?:week|month))\b/i;

/** Explicit urgency wording with no date attached (F10). */
export const URGENCY_REGEX =
  /\b(?:asap|as\s+soon\s+as\s+possible|soon|quickly|urgent(?:ly)?|immediately|right\s+away|no\s+fixed\s+deadline|in\s+a\s+hurry|fast\s+track)\b/i;

/** Money / budget patterns (F9). */
export const MONEY_PATTERNS = [
  /(?:\$\s?\d[\d,]*(?:\.\d{2})?)/g,
  /(?:\b\d[\d,]*(?:\.\d{1,2})?\s*(?:USD|INR|EUR|GBP|dollars?|rupees?|lakh|crore|k\b|million)\b)/gi,
  /(?:\b(?:budget|price|pricing|cost|charge|fee|quote)\s*(?:of|is|:|around|about|under|within|below|maximum|max)?\s*\$?\s*\d[\d,]*)\b/gi,
  /(?:\b(?:under|within|below|maximum|max|no\s+more\s+than)\s+\$?\s*\d[\d,]*)\b/gi,
];

/** Dates: explicit formats (F10). */
export const DATE_PATTERNS = [
  // 15 January 2027 / 15 Jan 2027 / January 15, 2027
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s+\d{2,4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{2,4})?)\b/gi,
  // ISO: 2026-01-10
  /\b\d{4}-\d{2}-\d{2}\b/g,
  // Slash/dash: 12/05/2026 or 12-05-2026
  /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/g,
  // by/on/until + weekday
  /\b(?:by|before|until|on)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
  // by 5 March / until 2026-01-10 style after a preposition
  /\b(?:by|before|until|deadline)\s*[:\-]?\s*\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi,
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
