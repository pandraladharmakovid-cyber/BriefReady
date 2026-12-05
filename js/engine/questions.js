/**
 * F29 — Prioritised client questions (High / Medium / Low).
 * Sources: missing/unclear core decisions, every flagged vague term
 * (with its clarifying question from the dictionary), and unclear points.
 * Deduplicated, sorted by priority, capped short — ready to copy (F31).
 */

const RANK = { high: 0, medium: 1, low: 2 };

export function generateQuestions({ vagueFlags, decisions, points }) {
  const out = [];
  const seen = new Set();

  const add = (text, priority) => {
    if (!text) return;
    const key = text.toLowerCase().trim();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ id: `q${out.length + 1}`, text: text.trim(), priority, source: 'generated' });
  };

  // 1. Decisions the request does not settle (highest value questions first)
  for (const d of decisions) {
    if (d.status === 'missing' || d.status === 'unclear') add(d.question, d.priority);
  }

  // 2. Every vague term → its clarifying question from the dictionary (F16)
  for (const v of vagueFlags) add(v.question, v.priority);

  // 3. Unclear points → a direct confirmation question
  for (const p of points) {
    if (p.status !== 'unclear') continue;
    if (p.category === 'date') {
      add('By exactly which date do you need this delivered?', 'high');
    } else {
      add(`Can you confirm what you meant by: “${p.label}”?`, p.category === 'deliverable' ? 'high' : 'medium');
    }
  }

  out.sort((a, b) => RANK[a.priority] - RANK[b.priority]);
  return out.slice(0, 15);
}
