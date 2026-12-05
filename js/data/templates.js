/**
 * Round 3 Module #2 — Project-Type Brief Templates.
 * Templates NEVER invent facts: every template-specific decision starts as
 * Missing (or Unclear if only fuzzy wording exists) unless an exact substring
 * in the client's text confirms it. Templates add questions, never assumptions.
 */

export const PROJECT_TEMPLATES = [
  {
    id: 'general',
    label: 'General (Auto)',
    description: 'Standard 8-decision rubric for any freelance or studio request.',
    decisions: [],
  },
  {
    id: 'website',
    label: 'Website',
    description: 'Adds SEO/analytics, revision rounds, and post-launch handoff checks.',
    decisions: [
      {
        id: 'tpl-seo',
        label: 'SEO & analytics',
        question: 'Should basic on-page SEO metadata or analytics setup be included?',
        priority: 'medium',
        detect: /\b(?:seo|meta\s+tags?|sitemap|google\s+analytics|plausible|search\s+console|analytics\s+setup)\b/i,
        ambiguous: /\b(?:rank\s+on\s+google|search\s+engines?|traffic|analytics)\b/i,
      },
      {
        id: 'tpl-revisions',
        label: 'Revision rounds',
        question: 'How many rounds of design/content revisions are expected before launch?',
        priority: 'medium',
        detect: /\b\d+\s*(?:rounds?\s+of\s+)?revisions?\b|\b(?:one|two|three)\s+revisions?\b/i,
        ambiguous: /\b(?:revisions?|tweaks?|iterations?|changes?)\b/i,
      },
      {
        id: 'tpl-handoff',
        label: 'Handoff & maintenance',
        question: 'After launch, do you handle updates yourself or need ongoing maintenance?',
        priority: 'low',
        detect: /\b(?:ongoing\s+maintenance|monthly\s+retainer|self[\s-]?manage|hand[\s-]?off\s+training|no\s+maintenance)\b/i,
        ambiguous: /\b(?:maintenance|support|updates?\s+later|hand[\s-]?off)\b/i,
      },
    ],
  },
  {
    id: 'app',
    label: 'Web / Mobile App',
    description: 'Adds authentication/roles, data storage, and store/release target checks.',
    decisions: [
      {
        id: 'tpl-auth',
        label: 'User accounts & roles',
        question: 'Do users log in, and which roles are needed (guest, member, admin)?',
        priority: 'high',
        detect: /\b(?:user\s+roles?|admin\s+role|sso|oauth|email\s+login|sign[\s-]?in\s+with|no\s+login)\b/i,
        ambiguous: /\b(?:login|accounts?|users?|profiles?|members?)\b/i,
      },
      {
        id: 'tpl-data',
        label: 'Data & integrations',
        question: 'Where is app data stored, and must it connect to any existing API or database?',
        priority: 'high',
        detect: /\b(?:postgres(?:ql)?|mysql|supabase|firebase|mongodb|sqlite|rest\s+api|graphql|local[\s-]?only)\b/i,
        ambiguous: /\b(?:database|backend|sync|cloud|api)\b/i,
      },
      {
        id: 'tpl-release',
        label: 'Store / release target',
        question: 'Are we shipping to the App Store, Google Play, or the web browser — and under whose developer account?',
        priority: 'medium',
        detect: /\b(?:app\s+store|google\s+play|play\s+store|testflight|web[\s-]?only)\b/i,
        ambiguous: /\b(?:publish|release|launch|store)\b/i,
      },
    ],
  },
  {
    id: 'branding',
    label: 'Branding & Identity',
    description: 'Adds deliverable file formats, usage rights, and concept/revision rounds.',
    decisions: [
      {
        id: 'tpl-formats',
        label: 'Deliverable file formats',
        question: 'Which final file formats do you need (SVG, AI/EPS vector, PNG, PDF brand guide)?',
        priority: 'high',
        detect: /\b(?:svg|eps|ai\s+files?|vector\s+files?|pdf\s+guide|png\s+and\s+svg)\b/i,
        ambiguous: /\b(?:files?|formats?|high[\s-]?res|print[\s-]?ready)\b/i,
      },
      {
        id: 'tpl-rights',
        label: 'Usage & IP rights',
        question: 'Where will the brand assets be used (digital, print, packaging, trademark), and do you require full source files?',
        priority: 'medium',
        detect: /\b(?:commercial\s+rights?|full\s+ownership|ip\s+transfer|source\s+files?|print\s+and\s+digital|trademark)\b/i,
        ambiguous: /\b(?:rights?|ownership|packaging|merch)\b/i,
      },
      {
        id: 'tpl-concepts',
        label: 'Initial concepts & revisions',
        question: 'How many initial logo concepts and revision rounds are expected?',
        priority: 'medium',
        detect: /\b\d+\s*(?:initial\s+)?(?:concepts?|options?|directions?|revisions?)\b/i,
        ambiguous: /\b(?:concepts?|options?|ideas?|revisions?)\b/i,
      },
    ],
  },
  {
    id: 'content',
    label: 'Content & Copy',
    description: 'Adds word count/volume, target audience & voice, and review/SEO rules.',
    decisions: [
      {
        id: 'tpl-volume',
        label: 'Word count / piece count',
        question: 'How many articles, pages, or words per piece are required?',
        priority: 'high',
        detect: /\b\d[\d,]*\s*(?:words?|articles?|posts?|emails?|scripts?)\b/i,
        ambiguous: /\b(?:short|long[\s-]?form|several\s+posts?|blog\s+posts?)\b/i,
      },
      {
        id: 'tpl-audience',
        label: 'Target audience & tone',
        question: 'Who is the reader, and what tone of voice or style guide should we follow?',
        priority: 'medium',
        detect: /\b(?:target\s+audience|b2b|b2c|tone\s+of\s+voice|editorial\s+guide|brand\s+voice)\b/i,
        ambiguous: /\b(?:friendly|formal|casual|conversational|tone)\b/i,
      },
      {
        id: 'tpl-edits',
        label: 'Editing & approval rounds',
        question: 'How many editing rounds are included, and who gives final copy sign-off?',
        priority: 'medium',
        detect: /\b\d+\s*(?:editing|revision|proofreading)\s+rounds?\b/i,
        ambiguous: /\b(?:edits?|revisions?|proofread)\b/i,
      },
    ],
  },
];

export function getTemplateById(id) {
  return PROJECT_TEMPLATES.find((t) => t.id === id) || PROJECT_TEMPLATES[0];
}
