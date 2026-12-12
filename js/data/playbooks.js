/**
 * Local Studio Playbook schema (v1).
 * Playbooks are imported/exported as ordinary JSON files; the app never uploads
 * them. Limits keep user-authored patterns and prompts predictable and safe.
 */
export const STUDIO_PLAYBOOK_SCHEMA_VERSION = 1;
export const MAX_PLAYBOOK_WORDS = 50;
export const MAX_PLAYBOOK_QUESTIONS = 10;

export const EMPTY_STUDIO_PLAYBOOK = {
  schemaVersion: STUDIO_PLAYBOOK_SCHEMA_VERSION,
  name: 'My Studio Playbook',
  redFlagWords: [],
  mandatoryQuestions: [],
};

const PRIORITIES = new Set(['high', 'medium', 'low']);

function normalizeText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function cleanPriority(value) {
  const priority = String(value || 'high').toLowerCase();
  return PRIORITIES.has(priority) ? priority : null;
}

/** Validate and normalize a parsed .json object. The input is never mutated. */
export function validateStudioPlaybook(input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['The playbook must be a JSON object.'] };
  }
  if (input.schemaVersion !== STUDIO_PLAYBOOK_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${STUDIO_PLAYBOOK_SCHEMA_VERSION}.`);
  }

  const name = normalizeText(input.name || 'My Studio Playbook');
  if (!name || name.length > 80) errors.push('Playbook name must be 1–80 characters.');

  const rawWords = input.redFlagWords ?? [];
  const rawQuestions = input.mandatoryQuestions ?? [];
  if (!Array.isArray(rawWords)) errors.push('redFlagWords must be an array.');
  if (!Array.isArray(rawQuestions)) errors.push('mandatoryQuestions must be an array.');
  if (Array.isArray(rawWords) && rawWords.length > MAX_PLAYBOOK_WORDS) errors.push(`Use at most ${MAX_PLAYBOOK_WORDS} red-flag words.`);
  if (Array.isArray(rawQuestions) && rawQuestions.length > MAX_PLAYBOOK_QUESTIONS) errors.push(`Use at most ${MAX_PLAYBOOK_QUESTIONS} mandatory questions.`);

  const redFlagWords = [];
  const seenTerms = new Set();
  if (Array.isArray(rawWords)) {
    rawWords.forEach((entry, index) => {
      const item = entry && typeof entry === 'object' ? entry : {};
      const term = normalizeText(item.term);
      const reason = normalizeText(item.reason);
      const question = normalizeText(item.question);
      const priority = cleanPriority(item.priority);
      if (!term || term.length > 48 || !/[\p{L}\p{N}]/u.test(term)) {
        errors.push(`redFlagWords[${index}].term must contain 1–48 letters or numbers.`);
        return;
      }
      if (!reason || reason.length > 240) errors.push(`redFlagWords[${index}].reason must contain 1–240 characters.`);
      if (!question || question.length > 240) errors.push(`redFlagWords[${index}].question must contain 1–240 characters.`);
      if (!priority) errors.push(`redFlagWords[${index}].priority must be high, medium, or low.`);
      const key = term.toLocaleLowerCase();
      if (seenTerms.has(key)) errors.push(`Duplicate red-flag term: “${term}”.`);
      seenTerms.add(key);
      if (reason && question && priority) redFlagWords.push({ term, reason, question, priority });
    });
  }

  const mandatoryQuestions = [];
  const seenQuestions = new Set();
  if (Array.isArray(rawQuestions)) {
    rawQuestions.forEach((entry, index) => {
      const item = typeof entry === 'string' ? { question: entry } : (entry || {});
      const question = normalizeText(item.question);
      const priority = cleanPriority(item.priority);
      if (!question || question.length > 240) {
        errors.push(`mandatoryQuestions[${index}].question must contain 1–240 characters.`);
        return;
      }
      if (!priority) errors.push(`mandatoryQuestions[${index}].priority must be high, medium, or low.`);
      const key = question.toLocaleLowerCase();
      if (seenQuestions.has(key)) errors.push(`Duplicate mandatory question: “${question}”.`);
      seenQuestions.add(key);
      if (priority) mandatoryQuestions.push({ question, priority });
    });
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    errors: [],
    playbook: {
      schemaVersion: STUDIO_PLAYBOOK_SCHEMA_VERSION,
      name,
      redFlagWords,
      mandatoryQuestions,
    },
  };
}

/** Safe internal fallback for callers that receive unchecked options. */
export function normalizeStudioPlaybook(input) {
  if (!input) return { ...EMPTY_STUDIO_PLAYBOOK, redFlagWords: [], mandatoryQuestions: [] };
  const result = validateStudioPlaybook(input);
  return result.ok
    ? result.playbook
    : { ...EMPTY_STUDIO_PLAYBOOK, redFlagWords: [], mandatoryQuestions: [] };
}

export function createStudioPlaybookJson(playbook) {
  const result = validateStudioPlaybook(playbook);
  if (!result.ok) throw new TypeError(`Invalid Studio Playbook: ${result.errors.join(' ')}`);
  return `${JSON.stringify(result.playbook, null, 2)}\n`;
}
