/**
 * F9 & F27 — Constraints, budget, and Definition-of-Done detector.
 *   - Runs money & open-budget matching at the SENTENCE level so comma-split
 *     clauses ("Budget is 500, maybe more", "between $500 and $1000") stay unified,
 *     while never leaking across sentence boundaries ("Pages: Home, About. Budget is $800 max.").
 *   - Extracts explicit Definition-of-Done / acceptance criteria clauses (F27).
 *   - Extracts explicit restrictions ("no WordPress", "mobile only") and platforms.
 */
import {
  MONEY_PATTERNS,
  OPEN_BUDGET_PATTERN,
  HEDGED_BUDGET_REGEX,
  CONDITIONAL_REGEX,
  DONE_SENTENCE_REGEX,
  PLATFORM_RE,
} from '../../data/lexicons.js';

const RESTRICTION_RE =
  /\b(?:no|not|don['’]?t|do\s+not|never|avoid|without|except|only|must\s+not|cannot|can['’]?t|isn['’]?t|aren['’]?t)\s+[^,.;!?]{2,60}/i;
const PLATFORM_NEGATION_PREFIX_RE =
  /\b(?:no|not|don['’]?t|do\s+not|doesn['’]?t|does\s+not|without|avoid|never|must\s+not|cannot|can['’]?t)\b[^,.;!?]*$/i;
const PLATFORM_NEGATION_SUFFIX_RE =
  /^\s*(?:(?:is|are|was|were|should\s+be|must\s+be)\s+)?(?:not\s+(?:wanted|allowed|needed|required|preferred|supported|used)|(?:nahi|nahin)(?:\s+chahiye)?)(?:\b|$)/i;

export function extractConstraints({ clauses, sentences = [], text = '' }) {
  const out = [];
  const sentenceList = sentences.length ? sentences : (text ? [{ text, start: 0, end: text.length }] : clauses);

  // 1. Sentence-scoped budget / money & Definition-of-Done extraction
  for (const sent of sentenceList) {
    const st = sent.text;
    const moneyHits = [];

    for (const re of MONEY_PATTERNS) {
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
      let m;
      while ((m = g.exec(st)) !== null) {
        const clean = m[0].trim().replace(/[,;]+$/, '').trim();
        if (clean) {
          moneyHits.push({ text: clean, index: m.index + m[0].indexOf(clean), isOpen: false });
        }
        if (m[0].length === 0) g.lastIndex += 1;
      }
    }

    const openRe = new RegExp(OPEN_BUDGET_PATTERN.source, 'gi');
    let om;
    while ((om = openRe.exec(st)) !== null) {
      const clean = om[0].trim();
      if (clean) {
        moneyHits.push({ text: clean, index: om.index + om[0].indexOf(clean), isOpen: true });
      }
      if (om[0].length === 0) openRe.lastIndex += 1;
    }

    moneyHits.sort((a, b) => a.index - b.index || (b.index + b.text.length) - (a.index + a.text.length));
    const mergedMoneyHits = [];
    for (const hit of moneyHits) {
      const prev = mergedMoneyHits[mergedMoneyHits.length - 1];
      const hitEnd = hit.index + hit.text.length;
      const prevEnd = prev ? prev.index + prev.text.length : -1;
      if (prev && hit.index < prevEnd) {
        // Complementary patterns can overlap: keep the union so currency suffixes
        // such as “INR” are not lost after an amount (`Budget 50k INR`).
        if (hitEnd > prevEnd) prev.text = st.slice(prev.index, hitEnd).trim();
        prev.isOpen ||= hit.isOpen;
        continue;
      }
      mergedMoneyHits.push({ ...hit });
    }

    for (const hit of mergedMoneyHits) {
      const hitEnd = hit.index + hit.text.length;
      const label = hit.text.replace(/\s+/g, ' ');
      const localWindow = st.slice(Math.max(0, hit.index - 24), Math.min(st.length, hitEnd + 28));
      const isHedged = hit.isOpen
        || HEDGED_BUDGET_REGEX.test(label)
        || HEDGED_BUDGET_REGEX.test(localWindow)
        || CONDITIONAL_REGEX.test(localWindow);

      out.push({
        category: 'constraint',
        label,
        start: sent.start + hit.index,
        end: sent.start + hitEnd,
        isMoney: true,
        forceUnclear: isHedged,
        reason: hit.isOpen
          ? `Open or non-numeric budget (“${label}”) — confirm an exact figure or cap.`
          : isHedged
            ? `Approximate or undecided budget (“${label}”) — confirm an exact figure or hard cap.`
            : '',
      });
    }

    // Sentence-scoped Definition of Done / acceptance criteria (F27)
    const doneRe = new RegExp(DONE_SENTENCE_REGEX.source, 'gi');
    let dm;
    while ((dm = doneRe.exec(st)) !== null) {
      const clean = dm[0].trim().replace(/[.]+$/, '').trim();
      if (clean) {
        const idx = dm.index + dm[0].indexOf(clean);
        let label = clean.replace(/\s+/g, ' ');
        if (label.length > 110) label = label.slice(0, 109).trimEnd() + '…';
        out.push({
          category: 'dod',
          label,
          start: sent.start + idx,
          end: sent.start + idx + clean.length,
        });
      }
      if (dm[0].length === 0) doneRe.lastIndex += 1;
    }
  }

  // 2. Clause-scoped explicit restrictions & platforms
  for (const cl of clauses) {
    const t = cl.text;

    const rest = t.match(RESTRICTION_RE);
    if (rest) {
      const start = cl.start + rest.index;
      let label = rest[0].trim().replace(/\s+/g, ' ');
      if (label.length > 90) label = label.slice(0, 89).trimEnd() + '…';
      out.push({ category: 'constraint', label, start, end: start + rest[0].length });
    }

    const plat = t.match(PLATFORM_RE);
    if (plat) {
      const pStart = plat.index;
      const pEnd = pStart + plat[0].length;
      const preceding = t.slice(0, pStart);
      const following = t.slice(pEnd);
      const isNegated = PLATFORM_NEGATION_PREFIX_RE.test(preceding)
        || PLATFORM_NEGATION_SUFFIX_RE.test(following);
      if (!isNegated) {
        const start = cl.start + pStart;
        out.push({
          category: 'constraint',
          label: `Platform: ${plat[0]}`,
          start,
          end: start + plat[0].length,
        });
      }
    }
  }
  return out;
}
