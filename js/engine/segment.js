/**
 * Pipeline stage 2 — Segment.
 * Splits the text into sentences and clauses, each carrying exact
 * [start, end) offsets into the original string.
 */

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
        const next = j < line.end ? text[j] : '';
        // Boundary when followed by whitespace + capital/quote/digit, line end, or another ender
        if (j >= line.end || /[A-Z"'(\d]/.test(next) || '.!?;'.includes(next)) {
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
