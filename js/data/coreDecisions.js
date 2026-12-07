/**
 * F17 — Missing-decision checklist.
 * A fixed rubric of decisions every brief must settle. Each decision carries
 * a detection regex (confirmed when it matches with a real quote), an optional
 * ambiguity regex (unclear when only fuzzy wording is present), the question
 * that settles it, and its priority for the client question list (F29).
 */

export const CORE_DECISIONS = [
  {
    id: 'pages',
    label: 'Pages / scope',
    question: 'How many pages or screens are required, and what belongs on each?',
    priority: 'high',
    detect: /\b\d+[\s-]*(?:pages?|screens?|sections?|slides?|views?)\b|\b(?:single[\s-]?page|one[\s-]?page)\b|\b(?:pages?|screens?|sections?)\s*(?:count|list|structure|plan)\b/i,
    ambiguous: /\b(?:multi[\s-]?page|pages?|screens?|sections?)\b/i,
  },
  {
    id: 'features',
    label: 'Features & functionality',
    question: 'Which exact features must the first version include?',
    priority: 'high',
    useFeatureResults: true, // confirmed when a verified feature point exists
    ambiguous: /\b(?:features?|functionality|must|should|include|support)\b/i,
  },
  {
    id: 'content',
    label: 'Content owner',
    question: 'Who provides the text, images and logo — you, me, or someone else?',
    priority: 'high',
    useContentResults: true, // synced with verified content/media responsibility points
    detect: /\b(?:content|images|photos|picture|copy|text|logo)s?\s+(?:will\s+be|is\s+to\s+be|to\s+be|should\s+be)\s+(?:provided|supplied|written|created|approved|recorded)\b|\b(?:provide|supply|write|source|record)\s+(?:the\s+)?(?:content|images|photos|copy|logo)\b|\b(?:client|you|we|i)\s+(?:will|shall|should|must|can)\s+(?:provide|supply|write|create|record|source)\b/i,
    ambiguous: /\b(?:content|images|photos|copy|logo)\b/i,
  },
  {
    id: 'deadline',
    label: 'Deadline',
    question: 'By exactly which date must the project be delivered?',
    priority: 'high',
    useDateResults: true, // synced with verified explicit vs relative/weekday/urgency date points
    detect: /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b)/i,
    ambiguous: /\b(?:asap|as\s+soon\s+as\s+possible|soon|quickly|urgent(?:ly)?|immediately|next\s+week|this\s+week|next\s+month|monday|tuesday|wednesday|thursday|friday|saturday|sunday|deadline|kal\s+tak|parso|agle\s+hafte|agla\s+hafta|jaldi|fatafat|turant)\b/i,
  },
  {
    id: 'budget',
    label: 'Budget',
    question: 'What is the exact budget or maximum cap for this project?',
    priority: 'high',
    useBudgetResults: true, // synced with verified fixed/cap vs hedged/range money points
    detect: /[$₹€£]\s?\d[\d,]*(?:\.\d{1,2})?|\b(?:Rs\.?|INR|USD|EUR|GBP)\s*\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:USD|INR|EUR|GBP|Rs\.?|dollars?|rupees?|hazaar|hazar|lakhs?|lacs?|crores?|cr\b|k\b)\b|\b(?:budget|price|pricing|cost)\s*(?:of|is|hai|:|under|within|below|maximum|max)?\s*[$₹€£]?\s*\d|\b(?:under|within|below|maximum|max|zyada\s+se\s+zyada)\s+[$₹€£]?\s*\d[\d,]*/i,
    ambiguous: /\b(?:budget|affordable|cheap|budget-friendly|price|cost|quote|ballpark|sasta|lagbhag|aas\s*paas)\b/i,
  },
  {
    id: 'done',
    label: 'Definition of done',
    question: 'How will we both know the work is finished and accepted?',
    priority: 'high',
    useDodResults: true, // synced with extracted dod points when present
    detect: /\b(?:(?:the\s+)?(?:project|site|website|app|work|system|build|design)\s+is\s+)?(?:done|finished|complete|completed|approved)\s+when\s+[^.!?\n;]{3,160}|\b(?:acceptance\s+criteria|sign[\s-]?off|signoff|definition\s+of\s+done|looks\s+good\s+to|criteria\s+for\s+approval)\b/i,
    ambiguous: /\b(?:done|finished|complete|approved|approval|accept)\b/i,
  },
  {
    id: 'platform',
    label: 'Platform / hosting',
    question: 'Which platform, hosting or tech stack must be used?',
    priority: 'medium',
    detect: /\b(?:wordpress|shopify|wix|squarespace|react|next\.?js|vue|angular|webflow|hosting|domain|cms|ios|android|flutter|pwa|stripe|paypal)\b/i,
    ambiguous: /\b(?:responsive|mobile|desktop|browser|platform|host)\b/i,
  },
  {
    id: 'design',
    label: 'Design direction',
    question: 'Which brands or sites should the design look like? Please share 2–3 examples.',
    priority: 'medium',
    detect: /\b(?:brand|colou?rs?|typography|style\s+guide|logo|visual\s+identity|mood\s?board|reference\s+sites?|look\s+like)\b/i,
    ambiguous: /\b(?:modern|clean|simple|professional|sleek|fresh|premium|beautiful|stunning|user-friendly|intuitive)\b/i,
  },
];
