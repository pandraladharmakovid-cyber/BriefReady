/**
 * Pipeline stage 2 — Segment (with Speaker-Aware Chat Log Splitting).
 *
 * 1. Detects multi-turn chat logs (WhatsApp timestamps `[10:15 AM] Rahul:`,
 *    `12/05/2026, 10:15 - Client:`, or multi-line `Client:` / `Me:` threads)
 *    without confusing single-block brief labels (`Deadline:`, `Budget:`, `Pages:`).
 * 2. Preserves 100% exact [start, end) character offsets into the original pasted string:
 *    chat timestamps and builder (`Me:` / `Freelancer:`) turns are masked with same-length
 *    spaces in `chat.clientText` and excluded from client clause extraction so builder
 *    questions or WhatsApp dates never fabricate client requirements.
 * 3. Guards decimal numbers ("1.5 lakh", "2.5k", "$49.99"), dotted tech names ("Next.js"),
 *    and abbreviations ("Rs. 50,000", "approx. $500", "Jan. 15").
 */

const ABBREV_BEFORE_DOT_RE =
  /(?:^|[\s(])(?:Rs|approx|ca|vs|Mr|Mrs|Ms|Dr|Prof|St|No|Fig|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|e\.g|i\.e)$/i;

const NON_SPEAKER_LABELS = new Set([
  'deadline', 'due', 'due date', 'launch', 'start', 'end', 'delivery', 'timeline', 'schedule', 'date', 'dates', 'time',
  'budget', 'price', 'pricing', 'cost', 'fee', 'quote', 'rate', 'payment',
  'pages', 'page', 'screens', 'sections', 'scope', 'deliverable', 'deliverables', 'items', 'output', 'outputs',
  'feature', 'features', 'functionality', 'requirements', 'requirement', 'specs', 'specification',
  'constraint', 'constraints', 'platform', 'hosting', 'tech', 'stack', 'cms',
  'responsibility', 'responsibilities', 'owner', 'content', 'copy', 'assets',
  'design', 'style', 'brand', 'branding', 'colors', 'colours', 'fonts', 'typography', 'theme',
  'reference', 'references', 'example', 'examples',
  'done', 'definition of done', 'dod', 'acceptance', 'acceptance criteria', 'criteria', 'sign-off', 'approval',
  'note', 'notes', 'ps', 'p.s', 'nb', 'important', 'warning', 'summary', 'overview', 'background', 'context',
  'about', 'project', 'goal', 'goals', 'objective', 'objectives', 'target', 'audience', 'users',
  'subject', 're', 'fw', 'fwd', 'to', 'from', 'cc', 'bcc', 'http', 'https', 'mailto', 'tel',
]);

const NON_SPEAKER_PATTERN =
  /^(?:phase|step|part|item|point|section|option|question|q|a|fig|table|version|v)\s*\d*$/i;

const EXPLICIT_CHAT_ROLE_RE =
  /^(?:client|customer|lead|buyer|founder|stakeholder|me|myself|freelancer|builder|designer|developer|dev|agency|studio)$/i;

const BUILDER_SPEAKER_RE =
  /^(?:me|myself|freelancer|builder|designer|developer|dev|agency|studio|my\s+team|our\s+agency)$/i;

// Matches `[12/05/2026, 10:15 AM] Name: ` or `12/05/2026, 10:15 am - Name: ` or `[10:15] Name: `
const TIMESTAMPED_SPEAKER_RE =
  /^\s*(?:\[\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?|\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*\]\s*|(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*[-–—]\s*)([A-Za-z][A-Za-z0-9 _.'-]{0,24}?)\s*:\s+/;

// Matches `Client: ` or `Rahul Sharma: ` at the start of a line
const PLAIN_SPEAKER_RE =
  /^\s*([A-Za-z][A-Za-z0-9 _.'-]{0,22}?)\s*:\s+/;

function cleanSpeakerName(raw) {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length > 24) return null;
  const words = cleaned.split(' ');
  if (words.length > 3) return null;
  const norm = cleaned.toLowerCase().replace(/\.$/, '');
  if (NON_SPEAKER_LABELS.has(norm) || NON_SPEAKER_PATTERN.test(norm)) return null;
  return cleaned;
}

export function parseChatLog(text, rawLines) {
  const parsedLines = rawLines.map((ln) => {
    const slice = text.slice(ln.start, ln.end);
    if (!slice.trim()) return { ...ln, empty: true };

    const tm = slice.match(TIMESTAMPED_SPEAKER_RE);
    if (tm) {
      const speaker = cleanSpeakerName(tm[3]);
      if (speaker) {
        return {
          ...ln,
          empty: false,
          hasHeader: true,
          timestamped: true,
          timestamp: (tm[1] || tm[2] || '').trim(),
          speaker,
          bodyStart: ln.start + tm[0].length,
        };
      }
    }

    const pm = slice.match(PLAIN_SPEAKER_RE);
    if (pm) {
      const speaker = cleanSpeakerName(pm[1]);
      if (speaker) {
        return {
          ...ln,
          empty: false,
          hasHeader: true,
          timestamped: false,
          timestamp: '',
          speaker,
          bodyStart: ln.start + pm[0].length,
        };
      }
    }

    return { ...ln, empty: false, hasHeader: false, bodyStart: ln.start };
  });

  const headerLines = parsedLines.filter((l) => l.hasHeader);
  const hasTimestamped = headerLines.some((l) => l.timestamped);
  const distinctSpeakers = new Set(headerLines.map((l) => l.speaker.toLowerCase()));
  const hasExplicitRole = headerLines.some((l) => EXPLICIT_CHAT_ROLE_RE.test(l.speaker));

  const isChatLog =
    hasTimestamped
    || (headerLines.length >= 2 && (distinctSpeakers.size >= 2 || hasExplicitRole));

  if (!isChatLog) {
    return {
      isChatLog: false,
      turns: [],
      speakers: [],
      clientTurnCount: 0,
      builderTurnCount: 0,
      clientText: text,
      activeSpans: rawLines,
    };
  }

  const turns = [];
  let currentSpeaker = 'Client';
  let currentRole = 'client';
  let currentTimestamp = '';

  for (const pl of parsedLines) {
    if (pl.empty) continue;
    if (pl.hasHeader) {
      currentSpeaker = pl.speaker;
      currentRole = BUILDER_SPEAKER_RE.test(currentSpeaker) ? 'builder' : 'client';
      currentTimestamp = pl.timestamp || '';
      turns.push({
        speaker: currentSpeaker,
        speakerRole: currentRole,
        timestamp: currentTimestamp,
        lineStart: pl.start,
        bodyStart: pl.bodyStart,
        end: pl.end,
        continuation: false,
      });
    } else {
      turns.push({
        speaker: currentSpeaker,
        speakerRole: currentRole,
        timestamp: currentTimestamp,
        lineStart: pl.start,
        bodyStart: pl.start,
        end: pl.end,
        continuation: true,
      });
    }
  }

  const hasAnyClient = turns.some((t) => t.speakerRole === 'client');
  const activeTurns = hasAnyClient ? turns.filter((t) => t.speakerRole === 'client') : turns;

  // Build a same-length character mask so offsets into `clientText` are 100% identical to `text`
  const chars = Array.from(text, (ch) => (ch === '\n' || ch === '\r' ? ch : ' '));
  for (const t of activeTurns) {
    for (let i = t.bodyStart; i < t.end; i++) {
      chars[i] = text[i];
    }
  }
  const clientText = chars.join('');

  const seenSpeakers = [];
  for (const t of turns) {
    if (!seenSpeakers.some((s) => s.toLowerCase() === t.speaker.toLowerCase())) {
      seenSpeakers.push(t.speaker);
    }
  }

  const headerTurns = turns.filter((t) => !t.continuation);
  const clientTurnCount = headerTurns.filter((t) => t.speakerRole === 'client').length
    || activeTurns.length;
  const builderTurnCount = headerTurns.filter((t) => t.speakerRole === 'builder').length;

  return {
    isChatLog: true,
    turns,
    speakers: seenSpeakers,
    clientTurnCount,
    builderTurnCount,
    clientText,
    activeSpans: activeTurns.map((t) => ({
      start: t.bodyStart,
      end: t.end,
      speaker: t.speaker,
      speakerRole: t.speakerRole,
    })),
  };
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

  const chat = parseChatLog(text, rawLines);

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
