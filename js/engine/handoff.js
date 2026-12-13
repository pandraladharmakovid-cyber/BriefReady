// Derived, client-facing text only. Never rewrite the evidence or saved draft.
export function agenda(questions) {
  const rank = { high: 0, medium: 1, low: 2 };
  const seen = new Set();
  return questions.filter(q => !q.answered && q.text.trim())
    .sort((a, b) => Number(!!b.mandatory) - Number(!!a.mandatory)
      || (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1))
    .filter(q => {
      const key = q.text.trim().toLowerCase().replace(/\s+/g, ' ');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// Separate complete dates and labelled amounts before the phone matcher can
// consume part of a range. Unlabelled 5-5 phone numbers still need masking.
const DATE = String.raw`(?<!\d)(?:\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4})(?!\d)`;
const BUDGET = String.raw`\b(?:budget|price|cost|fee)\b[ \t]*(?:(?:is|of|hai)\b[ \t]*)?:?[ \t]*`;
const CURRENCY = String.raw`(?:₹|\b(?:rs\.?|inr|usd|eur|gbp)|[$€£])`;
const RANGE = String.raw`\d{1,9}[ \t]*[-–—][ \t]*\d{1,9}`;
const PROTECTED = new RegExp(`(${DATE}|${BUDGET}${RANGE}(?!\\d)|${CURRENCY}\\s*${RANGE}(?!\\d)|(?<!\\d)${RANGE}\\s*${CURRENCY}\\b)`, 'gi');

export function maskContacts(text) {
  return text.replace(/[\w.+%-]{1,100}@[\w.-]+\.[a-z]{2,}/gi, '[email]')
    .split(PROTECTED)
    .map((part, i) => i % 2 ? part : part.replace(/(?<!\d)\+?\(?(?:\d[ ().-]{0,3}){9,14}\d(?!\d)/g, '[phone]'))
    .join('');
}

export function handoff(a, { includeFields = false, mask = true } = {}) {
  const open = agenda(a.questions);
  const mandatory = open.filter(q => q.mandatory).length;
  const selected = includeFields ? open : open.slice(0, Math.max(3, mandatory));
  const conflicts = a.contradictions.length;
  const out = ['DRAFT • For client review', ''];
  if (conflicts) out.push('Please resolve conflicting requirements before sign-off:',
    ...a.contradictions.map(c => '- ' + (c.title || c.label || 'Check the original request')), '');
  if (includeFields) {
    for (const f of a.brief.fields) {
      const value = f.status === 'confirmed' && f.value ? f.value : 'To be confirmed';
      const source = f.edited || f.source === 'user' ? ' (author edit)' : '';
      out.push(f.label + source + ': ' + value);
    }
    out.push('');
  }
  out.push(selected.length ? 'Could you clarify the following?' : 'Please review the draft and flag any corrections.');
  selected.forEach((q, i) => out.push((i + 1) + '. ' + q.text.trim()));
  const text = out.join('\n');
  return { text: mask ? maskContacts(text) : text, conflicts, mandatory, total: open.length, shown: selected.length };
}
