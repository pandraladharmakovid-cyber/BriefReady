/**
 * Pipeline stage 2 — Segment.
 * Splits plain text, WhatsApp/Slack/DM chat logs, and email chains while keeping
 * exact offsets into the original source. Intake masking is same-length, so
 * skipped timestamps, headers, quoted replies, signatures, and non-client turns
 * never shift a citation.
 */
import { parseIntake } from './intake.js';

const ABBREV_BEFORE_DOT_RE =
  /(?:^|[\s(])(?:Rs|approx|ca|vs|Mr|Mrs|Ms|Dr|Prof|St|No|Fig|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|e\.g|i\.e)$/i;

// Kept as a named export for direct parser consumers and tests.
export function parseChatLog(text, rawLines) {
  return parseIntake(text, rawLines);
}

export function segment(text) {
  const rawLines = [];
  let lineStart = 0;
  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === '\n') {
      const end = i > lineStart && text[i - 1] === '\r' ? i - 1 : i;
      rawLines.push({ start: lineStart, end });
      lineStart = i + 1;
    }
  }

  const chat = parseIntake(text, rawLines);
  const sentences = [];
  for (const span of chat.activeSpans) {
    let s = span.start;
    for (let i = span.start; i < span.end; i++) {
      const c = text[i];
      if ('.!?;'.includes(c)) {
        let j = i + 1;
        while (j < span.end && ' \t'.includes(text[j])) j++;
        const hasSpace = j > i + 1;
        const next = j < span.end ? text[j] : '';

        let isBoundary = false;
        if (c === '.') {
          const beforeDot = text.slice(s, i);
          const isAbbrev = j < span.end && ABBREV_BEFORE_DOT_RE.test(beforeDot);
          if (!isAbbrev) {
            isBoundary =
              j >= span.end
              || '.!?;'.includes(next)
              || (hasSpace && /[A-Za-z"'(\d₹$€£]/.test(next));
          }
        } else {
          isBoundary =
            j >= span.end
            || '.!?;'.includes(next)
            || /[A-Za-z"'(\d₹$€£]/.test(next);
        }

        if (isBoundary) {
          const seg = text.slice(s, j);
          if (seg.trim()) {
            const sentObj = { text: seg, start: s, end: j };
            if (span.speaker) sentObj.speaker = span.speaker;
            sentences.push(sentObj);
          }
          s = j;
          i = j - 1;
        }
      }
    }
    const tail = text.slice(s, span.end);
    if (tail.trim()) {
      const sentObj = { text: tail, start: s, end: span.end };
      if (span.speaker) sentObj.speaker = span.speaker;
      sentences.push(sentObj);
    }
  }

  const clauses = [];
  for (const sent of sentences) clauses.push(...splitClauses(sent));
  return { sentences, clauses, chat };
}

function splitClauses(sent) {
  const out = [];
  const re = /,|;|:|\s+(?:and|but|then|aur)\s+|(?<!\d)\s+plus\s+|\s+&\s+/gi;
  let last = 0;
  let m;
  while ((m = re.exec(sent.text)) !== null) {
    const absStart = sent.start + last;
    const absEnd = sent.start + m.index;
    if (absEnd - absStart >= 6) {
      const clObj = { text: sent.text.slice(last, m.index), start: absStart, end: absEnd };
      if (sent.speaker) clObj.speaker = sent.speaker;
      out.push(clObj);
    }
    last = m.index + m[0].length;
  }
  const tailStart = sent.start + last;
  if (sent.end - tailStart >= 6) {
    const clObj = { text: sent.text.slice(last), start: tailStart, end: sent.end };
    if (sent.speaker) clObj.speaker = sent.speaker;
    out.push(clObj);
  }
  return out.length ? out : [sent];
}
