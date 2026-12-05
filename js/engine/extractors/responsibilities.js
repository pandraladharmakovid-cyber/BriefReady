/**
 * F11 — Responsibilities extractor (hardest extractor — limited coverage
 * by design; anything uncertain is labelled Unclear, never invented).
 * Who supplies content, images, hosting, approvals.
 */
import {
  RESPONSIBILITY_VERB_RE,
  ROLE_RE,
  RESPONSIBILITY_OBJECT_RE,
} from '../../data/lexicons.js';

const PATTERNS = [
  // Role + verb: "you will provide the content", "client will approve"
  () => new RegExp(
    `\\b(?:${source(RESPONSIBILITY_WORDS)})\\s+(?:will|shall|should|must|can|to)\\s+` +
    `(?:${source(RESPONSIBILITY_VERBS_LIST)})\\b[^,.;!?]{0,50}`,
    'i'
  ),
  // Verb + object: "provide the content", "source some ideas"
  () => new RegExp(
    `\\b(?:${source(RESPONSIBILITY_VERBS_LIST)})\\s+(?:the\\s+|some\\s+|our\\s+|your\\s+)?(?:${source(RESPONSIBILITY_OBJECTS_LIST)})\\b[^,.;!?]{0,40}`,
    'i'
  ),
  // Passive: "content will be provided", "images are to be supplied"
  () => new RegExp(
    `\\b(?:${source(RESPONSIBILITY_OBJECTS_LIST)})s?\\s+(?:will\\s+be|is\\s+to\\s+be|to\\s+be|should\\s+be)\\s+` +
    `(?:${source(RESPONSIBILITY_VERBS_LIST)})\\b[^,.;!?]{0,30}`,
    'i'
  ),
];

// Local copies so patterns can be composed into fresh RegExp instances.
const RESPONSIBILITY_WORDS = ['client', 'you', 'we', 'i', 'our team', 'the team', 'customer', 'they', 'writer', 'designer', 'developer', 'agency'];
const RESPONSIBILITY_VERBS_LIST = ['provide', 'supply', 'write', 'create', 'source', 'approve', 'own', 'host', 'buy', 'pay', 'manage', 'handle', 'deliver', 'send', 'record', 'choose'];
const RESPONSIBILITY_OBJECTS_LIST = ['content', 'image', 'photo', 'copy', 'text', 'logo', 'hosting', 'domain', 'budget', 'asset', 'brand', 'product photo', 'idea'];

function source(list) {
  return list.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
}

export function extractResponsibilities({ clauses }) {
  const out = [];
  for (const cl of clauses) {
    const t = cl.text;
    for (const make of PATTERNS) {
      const re = make();
      const m = re.exec(t);
      if (m) {
        const start = cl.start + m.index;
        let label = m[0].trim().replace(/\s+/g, ' ');
        if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
        out.push({ category: 'responsibility', label, start, end: start + m[0].length });
        break; // one responsibility point per clause keeps the list readable
      }
    }
  }
  return out;
}
