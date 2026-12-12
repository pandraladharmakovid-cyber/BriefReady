/**
 * F11 — Responsibilities extractor.
 * Extracts who supplies content, images, hosting, domain, or approvals.
 * Captures leading "or / maybe" qualifiers and flags uncertain alternative
 * handoffs ("I will provide the content, or maybe you can write it") as Unclear.
 */
import { HINGLISH_CONTENT_HANDOFF_RE } from '../../data/lexicons.js';

const RESPONSIBILITY_WORDS = [
  'client', 'you', 'your team', 'we', 'i', 'our team', 'the team',
  'customer', 'they', 'writer', 'designer', 'developer', 'agency', 'us', 'me',
];
const RESPONSIBILITY_VERBS_LIST = [
  'provide', 'supply', 'write', 'create', 'source', 'approve', 'own', 'host',
  'buy', 'pay', 'manage', 'handle', 'deliver', 'send', 'record', 'choose',
];
const RESPONSIBILITY_OBJECTS_LIST = [
  'content', 'image', 'images', 'photo', 'photos', 'picture', 'pictures',
  'copy', 'text', 'logo', 'hosting', 'domain', 'budget', 'asset', 'assets',
  'brand', 'product photo', 'product photos', 'idea', 'ideas', 'design',
];

function source(list) {
  return list.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
}

const PATTERNS = [
  // Role + modal + verb (+ object or pronoun "it/them"): "(or maybe) you can write it", "I will provide the content"
  () => new RegExp(
    `(?:\\b(?:or|either)\\s+)?(?:\\b(?:maybe|perhaps|possibly)\\s+)?\\b(?:${source(RESPONSIBILITY_WORDS)})\\s+(?:will|shall|should|must|can|could|might|may|to)\\s+` +
    `(?:${source(RESPONSIBILITY_VERBS_LIST)})\\b[^,.;!?]{0,50}`,
    'i'
  ),
  // Direct present-tense role + verb + explicit object: "you supply hosting and domain"
  () => new RegExp(
    `(?:\\b(?:or|either)\\s+)?(?:\\b(?:maybe|perhaps|possibly)\\s+)?\\b(?:${source(RESPONSIBILITY_WORDS)})\\s+(?:${source(RESPONSIBILITY_VERBS_LIST)})\\s+(?:the\\s+|some\\s+|our\\s+|your\\s+)?(?:${source(RESPONSIBILITY_OBJECTS_LIST)})\\b[^,.;!?]{0,40}`,
    'i'
  ),
  // Verb + object: "provide the content", "source some ideas"
  () => new RegExp(
    `\\b(?:${source(RESPONSIBILITY_VERBS_LIST)})\\s+(?:the\\s+|some\\s+|our\\s+|your\\s+)?(?:${source(RESPONSIBILITY_OBJECTS_LIST)})\\b[^,.;!?]{0,40}`,
    'i'
  ),
  // Passive: "content will be provided", "Hosting and domain will be bought by us"
  () => new RegExp(
    `\\b(?:${source(RESPONSIBILITY_OBJECTS_LIST)})(?:\\s+and\\s+(?:${source(RESPONSIBILITY_OBJECTS_LIST)}))?\\s+(?:will\\s+be|are\\s+to\\s+be|is\\s+to\\s+be|to\\s+be|should\\s+be)\\s+` +
    `(?:${source(RESPONSIBILITY_VERBS_LIST)}|provided|supplied|written|created|sourced|approved|owned|hosted|bought|paid|managed|handled)\\b[^,.;!?]{0,30}`,
    'i'
  ),
];

const DISJUNCTIVE_HANDOFF_SENTENCE_RE =
  /\bor\s+(?:maybe\s+|perhaps\s+|possibly\s+)?(?:you|your\s+team|we|i|our\s+team|client|designer|developer|agency|writer)\s+(?:will|can|could|might|may|should)?\s*(?:provide|supply|write|create|source|own|host|buy|handle)\b/i;

export function extractResponsibilities({ clauses, sentences = [] }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    const hinglishHandoff = HINGLISH_CONTENT_HANDOFF_RE.exec(t);
    if (hinglishHandoff) {
      const clean = hinglishHandoff[0].trim();
      const start = cl.start + hinglishHandoff.index + hinglishHandoff[0].indexOf(clean);
      out.push({
        category: 'responsibility',
        label: clean.replace(/\s+/g, ' '),
        start,
        end: start + clean.length,
      });
      continue;
    }

    const enclosingSent = sentences.find((s) => cl.start >= s.start && cl.end <= s.end);
    const sentText = enclosingSent ? enclosingSent.text : t;
    const isDisjunctiveSentence = DISJUNCTIVE_HANDOFF_SENTENCE_RE.test(sentText);

    for (const make of PATTERNS) {
      const re = make();
      const m = re.exec(t);
      if (m) {
        const clean = m[0].trim();
        const start = cl.start + m.index + m[0].indexOf(clean);
        let label = clean.replace(/\s+/g, ' ');
        if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';

        const isTentative = isDisjunctiveSentence || /\b(?:or\b|maybe|perhaps|possibly|might|could)\b/i.test(clean);
        const item = {
          category: 'responsibility',
          label,
          start,
          end: start + clean.length,
        };
        if (isTentative) {
          item.forceUnclear = true;
          item.reason = 'Uncertain or alternative responsibility handoff — confirm who owns this.';
        }
        out.push(item);
        break;
      }
    }
  }
  return out;
}
