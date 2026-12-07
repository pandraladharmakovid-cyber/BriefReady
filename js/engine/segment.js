/**
 * Pipeline stage 2 — Segment.
 * Splits the text into sentences and clauses, each carrying exact
 * [start, end) offsets into the original string.
 *
 * Guards decimal numbers ("1.5 lakh", "2.5k", "$49.99"), dotted tech names
 * ("Next.js"), and common abbreviations ("Rs. 50,000", "approx. $500", "Jan. 15")
 * so mid-token periods never chop values in half.
 */

const ABBREV_BEFORE_DOT_RE =
  /(?:^|[\s(])(?:Rs|approx|ca|vs|Mr|Mrs|Ms|Dr|Prof|St|No|Fig|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|e\.g|i\.e)$/i;

export function segment(text) {
  const lines = [];
  let lineStart = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === '\n') {
      lines.push({ start: lineStart, end: i });
      lineStart = i + 1;
    }
  }

  const sentences = [];
  for (const line of lines) {
    let s = line.start;
    for (let i = line.start; i < line.end; i++) {
      const c = text[i];
      if ('.!?;'.includes(c)) {
        let j = i + 1;
        while (j < line.end && ' \t'.includes(text[j])) j++;
        const hasSpace = j > i + 1;
        const next = j < line.end ? text[j] : '';

        let isBoundary = false;
        if (c === '.') {
          const beforeDot = text.slice(s, i);
          const isAbbrev = j < line.end && ABBREV_BEFORE_DOT_RE.test(beforeDot);
          if (!isAbbrev) {
            isBoundary =
              j >= line.end
              || '.!?;'.includes(next)
              || (hasSpace && /[A-Z"'(\d₹$€£]/.test(next));
          }
        } else {
          // !, ?, ;
          isBoundary =
            j >= line.end
            || '.!?;'.includes(next)
            || /[A-Z"'(\d₹$€£]/.test(next);
        }

        if (isBoundary) {
          const seg = text.slice(s, j);
          if (seg.trim()) sentences.push({ text: seg, start: s, end: j });
          s = j;
          i = j - 1;
        }
      }
    }
    const tail = text.slice(s, line.end);
    if (tail.trim()) sentences.push({ text: tail, start: s, end: line.end });
  }

  const clauses = [];
  for (const sent of sentences) clauses.push(...splitClauses(sent));

  return { sentences, clauses };
}

function splitClauses(sent) {
  const out = [];
  const re = /,|;|:|\s+(?:and|but|then)\s+|\s+&\s+/gi;
  let last = 0;
  let m;
  while ((m = re.exec(sent.text)) !== null) {
    const absStart = sent.start + last;
    const absEnd = sent.start + m.index;
    if (absEnd - absStart >= 6) {
      out.push({ text: sent.text.slice(last, m.index), start: absStart, end: absEnd });
    }
    last = m.index + m[0].length;
  }
  const tailStart = sent.start + last;
  if (sent.end - tailStart >= 6) {
    out.push({ text: sent.text.slice(last), start: tailStart, end: sent.end });
  }
  return out.length ? out : [sent];
}
