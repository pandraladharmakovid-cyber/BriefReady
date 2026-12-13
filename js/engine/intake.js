/**
 * Multi-format intake for copied chat logs and email threads.
 *
 * Source text is never rewritten. Message headers, non-client turns, quoted
 * replies, and signatures are excluded with a same-length mask, so all offsets
 * still point into the exact original text shown in the Original view.
 */

const NON_SPEAKER_LABELS = new Set([
  'deadline', 'due', 'due date', 'launch', 'start', 'end', 'delivery', 'timeline', 'schedule', 'date', 'dates', 'time',
  'budget', 'price', 'pricing', 'cost', 'fee', 'quote', 'rate', 'payment',
  'pages', 'page', 'screens', 'screen', 'sections', 'section', 'scope', 'deliverable', 'deliverables', 'items', 'output', 'outputs',
  'feature', 'features', 'functionality', 'requirements', 'requirement', 'specs', 'specification',
  'constraint', 'constraints', 'platform', 'hosting', 'tech', 'stack', 'cms',
  'responsibility', 'responsibilities', 'owner', 'content', 'copy', 'assets',
  'design', 'style', 'brand', 'branding', 'colors', 'colours', 'fonts', 'typography', 'theme',
  'reference', 'references', 'example', 'examples', 'done', 'definition of done', 'dod', 'acceptance', 'acceptance criteria', 'criteria',
  'note', 'notes', 'ps', 'p.s', 'nb', 'important', 'warning', 'summary', 'overview', 'background', 'context',
  'about', 'project', 'goal', 'goals', 'objective', 'objectives', 'target', 'audience', 'users',
  'subject', 're', 'fw', 'fwd', 'to', 'from', 'cc', 'bcc', 'http', 'https', 'mailto', 'tel',
  'hello team', 'hello all', 'hello everyone', 'hello folks', 'hi team', 'hi all', 'hey team',
  'another thing', 'one more thing', 'quick note', 'quick question', 'quick update', 'also note',
  'nice to have', 'nice-to-have', 'nice to haves', 'nice-to-haves', 'optional', 'optional features',
  'optional extras', 'required', 'mandatory', 'in scope',
  'must have', 'must-have', 'must haves', 'must-haves',
  'in addition', 'for context', 'to clarify',
]);

const ROLE_ALIASES = new Map([
  ['client', 'client'], ['customer', 'client'], ['lead', 'client'], ['buyer', 'client'],
  ['founder', 'client'], ['stakeholder', 'client'], ['requester', 'client'], ['owner', 'client'],
  ['freelancer', 'builder'], ['contractor', 'builder'], ['builder', 'builder'], ['developer', 'builder'],
  ['designer', 'builder'], ['writer', 'builder'], ['agency', 'builder'], ['studio', 'builder'],
  ['vendor', 'builder'], ['supplier', 'builder'], ['consultant', 'builder'], ['dev', 'builder'],
  ['me', 'builder'], ['myself', 'builder'], ['my team', 'builder'], ['our agency', 'builder'],
  ['our team', 'builder'],
]);

const EMAIL_FIELDS = new Set([
  'from', 'sender', 'to', 'cc', 'bcc', 'date', 'sent', 'subject', 'reply-to', 'return-path',
  'message-id', 'in-reply-to', 'references', 'received', 'mime-version', 'content-type',
  'content-transfer-encoding', 'delivered-to', 'x-from', 'x-to', 'x-cc', 'x-mailer',
]);
const EMAIL_FIELD_RE = /^\s*([A-Za-z][A-Za-z0-9-]{0,40}):\s*(.*)$/;
const EMAIL_QUOTE_MARKER_RE = /^\s*(?:On\b.{0,240}\bwrote:\s*|[-_]{2,}\s*Original Message\s*[-_]{2,}|Begin forwarded message\s*:?\s*)$/i;
const EMAIL_SIGNATURE_RE = /^\s*(?:--\s*|best(?:\s+regards)?[,]?|kind\s+regards[,]?|warm\s+regards[,]?|regards[,]?|sincerely[,]?|cheers[,]?|thanks[,]?|thank\s+you[,]?|sent\s+from\s+my\s+[\w -]+)\s*$/i;
const SIGNATURE_CONTACT_RE = /(?:\b(?:e-?mail|phone|mobile|tel(?:ephone)?|fax)\s*[:#]\s*|https?:\/\/|\bwww\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\+?\d[\d\s().-]{7,}\d)/i;
const SIGNATURE_REQUEST_RE = /\b(?:i|we|you|they|need|want|also|add|please|can|could|should|must|include|includes|included|provide|provides|create|build|make|design|require|requires|required|work|works|support|supports|keep|change|remove|chahiye|budget|deadline|website|site|homepage|mobile|responsive|logo|banner|form|content)\b/i;
const SLACK_TIME_ONLY_RE = /^\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:[APap][Mm])?\s*$/;
const SLACK_NAME_WITH_TIME_RE = /^\s*([A-Za-z][A-Za-z0-9 _.'-]{0,36}(?:\s*\([^()\r\n]{1,28}\))?)\s+(?:today\s+|yesterday\s+)?\d{1,2}:\d{2}(?::\d{2})?\s*(?:[APap][Mm])?\s*$/i;
const NON_SPEAKER_PATTERN = /^(?:phase|step|part|item|point|section|option|question|q|a|fig|table|version|v)\s*\d*$/i;

function normalizeRole(value) {
  return ROLE_ALIASES.get(String(value || '').trim().toLowerCase().replace(/[.:]/g, '')) || null;
}

function parseSpeakerLabel(raw) {
  let label = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!label || label.length > 56) return null;

  let declaredRole = null;
  const paren = label.match(/^(.*?)\s*\(\s*([^()]+?)\s*\)$/);
  if (paren) {
    const role = normalizeRole(paren[2]);
    if (role) {
      label = paren[1].trim();
      declaredRole = role;
    }
  }

  if (!declaredRole) {
    const roleFirst = label.match(/^(client|customer|lead|buyer|founder|stakeholder|requester|owner|freelancer|contractor|builder|developer|designer|writer|agency|studio|vendor|supplier|consultant|dev|me|myself|my team|our agency|our team)\s*[-–—]\s*(.+)$/i);
    if (roleFirst) {
      declaredRole = normalizeRole(roleFirst[1]);
      label = roleFirst[2].trim();
    } else {
      const roleLast = label.match(/^(.+?)\s*[-–—]\s*(client|customer|lead|buyer|founder|stakeholder|requester|owner|freelancer|contractor|builder|developer|designer|writer|agency|studio|vendor|supplier|consultant|dev)$/i);
      if (roleLast) {
        label = roleLast[1].trim();
        declaredRole = normalizeRole(roleLast[2]);
      }
    }
  }

  if (!declaredRole) declaredRole = normalizeRole(label);
  const cleaned = label.trim().replace(/^['"]|['"]$/g, '').replace(/\s+/g, ' ');
  const norm = cleaned.toLowerCase().replace(/[.:]$/, '');
  if (!cleaned || cleaned.length > 40 || NON_SPEAKER_LABELS.has(norm) || NON_SPEAKER_PATTERN.test(norm)) return null;
  if (cleaned.split(' ').length > 5) return null;
  return { speaker: cleaned, declaredRole };
}

function displayNameFromAddress(value) {
  const raw = String(value || '').trim();
  const angle = raw.match(/^\s*["']?([^<>"']*?)["']?\s*<[^>]+>/);
  const display = angle ? angle[1].trim() : raw.replace(/^mailto:/i, '').trim();
  const candidate = display || raw.match(/([A-Za-z0-9._%+-]+)@/)?.[1]?.replace(/[._-]+/g, ' ') || '';
  return parseSpeakerLabel(candidate);
}

function lineField(line) {
  const m = line.match(EMAIL_FIELD_RE);
  if (!m) return null;
  const key = m[1].toLowerCase();
  return EMAIL_FIELDS.has(key) ? { key, value: m[2] } : null;
}

function findEmailHeaderBlocks(rawLines, text) {
  const blocks = [];
  const quotedMarkerLine = rawLines.findIndex((ln) => EMAIL_QUOTE_MARKER_RE.test(text.slice(ln.start, ln.end)));
  const scanEnd = quotedMarkerLine >= 0 ? quotedMarkerLine : rawLines.length;

  for (let i = 0; i < scanEnd;) {
    const first = lineField(text.slice(rawLines[i].start, rawLines[i].end));
    if (!first) {
      i++;
      continue;
    }

    const fields = [];
    let j = i;
    while (j < scanEnd && j - i < 18) {
      const line = text.slice(rawLines[j].start, rawLines[j].end);
      const field = lineField(line);
      if (field) {
        fields.push(field);
        j++;
        continue;
      }
      if (/^\s+\S/.test(line) && fields.length) {
        fields[fields.length - 1].value += ` ${line.trim()}`;
        j++;
        continue;
      }
      break;
    }

    const hasBlankSeparator = j < scanEnd && !text.slice(rawLines[j].start, rawLines[j].end).trim();
    const from = fields.find((f) => f.key === 'from' || f.key === 'sender');
    const distinctHeaders = new Set(fields.map((f) => f.key));
    if (from && distinctHeaders.size >= 2 && hasBlankSeparator) {
      const role = displayNameFromAddress(from.value);
      blocks.push({
        startLine: i,
        bodyStartLine: j + 1,
        headerEndLine: j + 1,
        from: from.value,
        speaker: role?.speaker || '',
        declaredRole: role?.declaredRole || null,
        fields,
      });
      i = j + 1;
    } else {
      i++;
    }
  }
  return blocks;
}

function timestampPrefix(line) {
  const re = /^\s*(?:\[\s*(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4},?\s+)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?\s*\]\s*|(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4},?\s+)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?\s*[-–—]\s*|\d{1,2}:\d{2}(?::\d{2})?\s*[APap][Mm]\s+)/;
  const m = line.match(re);
  return m ? m[0].length : 0;
}

function parseChatHeader(line, lineStart) {
  const timeLength = timestampPrefix(line);
  const rest = line.slice(timeLength);
  const m = rest.match(/^\s*([A-Za-z][A-Za-z0-9 _.'-]{0,40}(?:\s*\([^()\r\n]{1,28}\))?)\s*:\s+/);
  if (!m) return null;
  const identity = parseSpeakerLabel(m[1]);
  if (!identity) return null;
  return {
    speaker: identity.speaker,
    declaredRole: identity.declaredRole,
    lineStart,
    bodyStart: lineStart + timeLength + m[0].length,
    timestamped: timeLength > 0,
    format: 'chat',
  };
}

function parseSlackHeader(line, lineStart) {
  const m = line.match(SLACK_NAME_WITH_TIME_RE);
  if (!m) return null;
  const identity = parseSpeakerLabel(m[1]);
  if (!identity) return null;
  return {
    speaker: identity.speaker,
    declaredRole: identity.declaredRole,
    lineStart,
    bodyStart: lineStart + line.length,
    timestamped: true,
    format: 'slack',
  };
}

function resolveRoles(turns) {
  const byName = new Map();
  for (const turn of turns) {
    const key = turn.speaker.toLowerCase();
    if (!byName.has(key)) byName.set(key, { explicit: new Set(), turns: [] });
    const entry = byName.get(key);
    if (turn.declaredRole) entry.explicit.add(turn.declaredRole);
    entry.turns.push(turn);
  }

  for (const entry of byName.values()) {
    // Infer only a role-free client counterpart to explicitly labelled builders, or a sole email sender.
    const others = [...byName.values()].filter((other) => other !== entry);
    const otherSideIsBuilder = others.length > 0
      && others.every((other) => other.explicit.size === 1 && other.explicit.has('builder'));
    const soleEmailSender = others.length === 0 && entry.turns[0].format === 'email';
    let role = 'unknown';
    if (entry.explicit.size === 1) role = [...entry.explicit][0];
    else if (entry.explicit.size === 0 && (otherSideIsBuilder || soleEmailSender)) role = 'client';
    for (const turn of entry.turns) turn.speakerRole = role;
  }
  return turns;
}

const JOB_TITLE_RE = /^\s*(?:director|founder|co-founder|ceo|manager|proprietor|partner|head of [a-z ]+)\s*(?:,|\||[-–—]|\bat\b)/i;

function hasSignatureRequestSignal(line) {
  const content = line.replace(/https?:\/\/\S+|\bwww\.\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d\s().-]{7,}\d/gi, ' ')
    .replace(/\b(?:e-?mail|phone|mobile|tel(?:ephone)?|fax)\s*[:#]\s*/gi, ' ');
  return SIGNATURE_REQUEST_RE.test(content);
}

function isSignatureStart(lines, index, endIndex) {
  const line = lines[index].text;
  if (!EMAIL_SIGNATURE_RE.test(line)) return false;
  if (/^\s*(?:--\s*|sent from my\s+)/i.test(line)) return true;
  const remainingNonEmpty = lines.slice(index + 1, endIndex)
    .map((x) => x.text.trim()).filter(Boolean);
  if (remainingNonEmpty.length < 1 || remainingNonEmpty.length > 4) return false;
  if (!remainingNonEmpty.some((x) => SIGNATURE_CONTACT_RE.test(x))) return false;
  return remainingNonEmpty.every((x) => x.length <= 120
    && (JOB_TITLE_RE.test(x) || !hasSignatureRequestSignal(x))
    && (!/[!?]|\.\s*$/.test(x) || SIGNATURE_CONTACT_RE.test(x)));
}

function blankMask(text) {
  // split('') preserves one UTF-16 code unit per index, matching String.slice offsets.
  return text.split('').map((ch) => (ch === '\n' || ch === '\r' ? ch : ' '));
}

/** Parse copied chat, Slack-like logs, and email headers without shifting offsets. */
export function parseIntake(text, rawLines) {
  const lines = rawLines.map((line, index) => ({
    ...line,
    index,
    text: text.slice(line.start, line.end),
    excluded: false,
    excludeReason: '',
  }));
  const emailBlocks = findEmailHeaderBlocks(rawLines, text);
  const isEmail = emailBlocks.length > 0;
  const headerBlockForLine = new Map();
  const messageRanges = [];

  for (let i = 0; i < emailBlocks.length; i++) {
    const block = emailBlocks[i];
    const nextStart = emailBlocks[i + 1]?.startLine ?? lines.length;
    const endLine = nextStart;
    for (let li = block.startLine; li < block.headerEndLine; li++) {
      lines[li].excluded = true;
      lines[li].excludeReason = 'email-header';
      headerBlockForLine.set(li, block);
    }
    messageRanges.push({ ...block, endLine });
  }

  let quotedLines = 0;
  let signatureLines = 0;
  for (const msg of messageRanges) {
    let quoted = false;
    let signature = false;
    for (let i = msg.bodyStartLine; i < msg.endLine; i++) {
      const line = lines[i];
      if (EMAIL_QUOTE_MARKER_RE.test(line.text)) quoted = true;
      if (quoted || /^\s*>/.test(line.text)) {
        line.excluded = true;
        line.excludeReason = 'quoted-reply';
        quotedLines++;
        continue;
      }
      if (signature || isSignatureStart(lines, i, msg.endLine)) {
        signature = true;
        line.excluded = true;
        line.excludeReason = 'signature';
        signatureLines++;
      }
    }
  }

  // Quoted replies and signature endings are also stripped from copied email bodies
  // where mail headers are absent but the standard markers are retained.
  if (!isEmail) {
    let quoted = false;
    let signature = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (EMAIL_QUOTE_MARKER_RE.test(line.text)) quoted = true;
      if (quoted || /^\s*>/.test(line.text)) {
        line.excluded = true;
        line.excludeReason = 'quoted-reply';
        quotedLines++;
        continue;
      }
      if (signature || isSignatureStart(lines, i, lines.length)) {
        signature = true;
        line.excluded = true;
        line.excludeReason = 'signature';
        signatureLines++;
      }
    }
  }

  const headerByLine = new Map();
  let hasTimestamped = false;
  let slackTimestampLines = new Set();
  if (!isEmail) {
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].excluded) continue;
      const parsed = parseChatHeader(lines[i].text, lines[i].start);
      if (parsed) {
        headerByLine.set(i, parsed);
        hasTimestamped ||= parsed.timestamped;
        continue;
      }
      const slack = parseSlackHeader(lines[i].text, lines[i].start);
      if (slack) {
        headerByLine.set(i, slack);
        hasTimestamped = true;
        continue;
      }
      if (i + 2 < lines.length && !lines[i].text.includes(':') && SLACK_TIME_ONLY_RE.test(lines[i + 1].text)) {
        const identity = parseSpeakerLabel(lines[i].text);
        if (identity && lines[i + 2].text.trim()) {
          headerByLine.set(i, {
            speaker: identity.speaker,
            declaredRole: identity.declaredRole,
            lineStart: lines[i].start,
            bodyStart: lines[i + 2].start,
            timestamped: true,
            format: 'slack-block',
          });
          slackTimestampLines.add(i + 1);
          lines[i + 1].excluded = true;
          lines[i + 1].excludeReason = 'chat-timestamp';
          hasTimestamped = true;
        }
      }
    }
  }

  let turns = [];
  let isChatLog = false;
  let emailHeaderCount = emailBlocks.length;
  let headerIndices = [];

  if (isEmail) {
    for (let i = 0; i < messageRanges.length; i++) {
      const msg = messageRanges[i];
      const bodyLineIndexes = [];
      for (let li = msg.bodyStartLine; li < msg.endLine; li++) {
        if (!lines[li].excluded && lines[li].text.trim()) bodyLineIndexes.push(li);
      }
      if (!bodyLineIndexes.length) continue;
      const firstLine = bodyLineIndexes[0];
      const lastLine = bodyLineIndexes[bodyLineIndexes.length - 1];
      turns.push({
        speaker: msg.speaker || 'Email sender',
        declaredRole: msg.declaredRole || null,
        lineStart: lines[firstLine].start,
        bodyStart: lines[firstLine].start,
        end: lines[lastLine].end,
        continuation: false,
        format: 'email',
        messageNumber: i + 1,
      });
    }
    turns = resolveRoles(turns);
    isChatLog = true;
  } else {
    headerIndices = [...headerByLine.keys()].sort((a, b) => a - b);
    const speakerKeys = new Set(headerIndices.map((i) => headerByLine.get(i).speaker.toLowerCase()));
    const hasExplicitRole = headerIndices.some((i) => headerByLine.get(i).declaredRole);
    isChatLog = headerIndices.length > 0
      && (headerIndices.length >= 2 || hasExplicitRole || hasTimestamped || speakerKeys.size >= 2);

    if (isChatLog) {
      for (let h = 0; h < headerIndices.length; h++) {
        const i = headerIndices[h];
        const nextHeader = headerIndices[h + 1] ?? lines.length;
        const head = headerByLine.get(i);
        const turnEnd = nextHeader > i ? lines[nextHeader - 1].end : lines.at(-1)?.end || head.bodyStart;
        turns.push({
          ...head,
          end: turnEnd,
          continuation: false,
          format: head.format || 'chat',
        });
      }
      turns = resolveRoles(turns);
    }
  }

  const structured = isEmail || isChatLog;
  const chars = blankMask(text);
  const activeSpans = [];

  if (!structured) {
    for (const line of lines) {
      if (!line.excluded) activeSpans.push({ start: line.start, end: line.end });
    }
  } else if (isEmail) {
    for (let ti = 0; ti < turns.length; ti++) {
      const turn = turns[ti];
      const msg = messageRanges[turn.messageNumber - 1];
      if (!msg || turn.speakerRole !== 'client') continue;
      for (let i = msg.bodyStartLine; i < msg.endLine; i++) {
        const line = lines[i];
        if (line.excluded || !line.text.trim()) continue;
        activeSpans.push({ start: line.start, end: line.end, speaker: turn.speaker, speakerRole: turn.speakerRole });
      }
    }
  } else {
    for (let ti = 0; ti < turns.length; ti++) {
      const turn = turns[ti];
      if (turn.speakerRole !== 'client') continue;
      const headerIndex = headerIndices[ti];
      const nextHeader = headerIndices[ti + 1] ?? lines.length;
      for (let i = headerIndex; i < nextHeader; i++) {
        const line = lines[i];
        if (line.excluded || !line.text.trim()) continue;
        const start = i === headerIndex ? turn.bodyStart : line.start;
        if (line.end > start) activeSpans.push({ start, end: line.end, speaker: turn.speaker, speakerRole: turn.speakerRole });
      }
    }
  }

  for (const span of activeSpans) {
    for (let i = span.start; i < span.end; i++) chars[i] = text[i];
  }
  const clientText = structured ? chars.join('') : text;

  const speakers = [];
  for (const turn of turns) {
    if (!speakers.some((s) => s.toLowerCase() === turn.speaker.toLowerCase())) speakers.push(turn.speaker);
  }
  const clientTurns = turns.filter((t) => t.speakerRole === 'client');
  const builderTurns = turns.filter((t) => t.speakerRole === 'builder');
  const unassignedTurns = turns.filter((t) => t.speakerRole === 'unknown');

  const excludedEmailHeaderLines = lines.filter((l) => l.excludeReason === 'email-header').length;
  const strippedSignatures = lines.filter((l) => l.excludeReason === 'signature').length;

  return {
    isChatLog,
    isEmail,
    format: isEmail ? 'email' : isChatLog ? (turns.some((t) => t.format === 'slack' || t.format === 'slack-block') ? 'slack' : 'chat') : 'plain',
    turns,
    speakers,
    clientTurnCount: clientTurns.length,
    builderTurnCount: builderTurns.length,
    unassignedTurnCount: unassignedTurns.length,
    excludedTurnCount: builderTurns.length + unassignedTurns.length,
    clientText,
    activeSpans: structured ? activeSpans : activeSpans.length ? activeSpans : rawLines,
    emailHeaderCount,
    emailHeaderLineCount: excludedEmailHeaderLines,
    quotedLineCount: quotedLines,
    signatureLineCount: strippedSignatures,
    strippedLineCount: lines.filter((l) => l.excluded).length,
    hasAmbiguousSpeakers: unassignedTurns.length > 0,
  };
}

function splitHeaderBody(source) {
  const match = /\r?\n\r?\n/.exec(source);
  if (!match) return { header: '', body: source };
  return {
    header: source.slice(0, match.index),
    body: source.slice(match.index + match[0].length),
  };
}

function parseMimeHeaderLines(header) {
  const result = new Map();
  for (const line of header.split(/\r?\n/)) {
    if (/^\s+/.test(line) && result.size) {
      const lastKey = [...result.keys()].at(-1);
      result.set(lastKey, `${result.get(lastKey)} ${line.trim()}`);
      continue;
    }
    const match = line.match(/^([A-Za-z][A-Za-z0-9-]{0,50}):\s*(.*)$/);
    if (match) result.set(match[1].toLowerCase(), match[2].trim());
  }
  return result;
}

function decodeQuotedPrintable(body) {
  const encoder = new TextEncoder();
  const bytes = [];
  for (let index = 0; index < body.length;) {
    if (body[index] === '=' && body[index + 1] === '\r' && body[index + 2] === '\n') {
      index += 3;
      continue;
    }
    if (body[index] === '=' && body[index + 1] === '\n') {
      index += 2;
      continue;
    }
    const hex = body.slice(index + 1, index + 3);
    if (body[index] === '=' && /^[0-9a-f]{2}$/i.test(hex)) {
      bytes.push(Number.parseInt(hex, 16));
      index += 3;
      continue;
    }
    const codePoint = body.codePointAt(index);
    const char = String.fromCodePoint(codePoint);
    bytes.push(...encoder.encode(char));
    index += char.length;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
}

function decodeBase64(body) {
  try {
    const compact = body.replace(/\s+/g, '');
    if (typeof globalThis.atob !== 'function') return '';
    const binary = globalThis.atob(compact);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function decodeEntityCodePoint(value, radix = 10) {
  const point = Number.parseInt(value, radix);
  if (!Number.isInteger(point) || point < 0 || point > 0x10FFFF || (point >= 0xD800 && point <= 0xDFFF)) {
    return '\uFFFD';
  }
  return String.fromCodePoint(point);
}

function htmlMailToPlainText(html) {
  return String(html || '')
    .replace(/<(?:br|hr)\b[^>]*>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6]|blockquote)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => decodeEntityCodePoint(code, 10))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => decodeEntityCodePoint(code, 16))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeHeaderWords(value) {
  return String(value)
    .replace(/(\?=)\s+(?==\?)/g, '$1')
    .replace(/=\?utf-8\?([bq])\?([^?]*)\?=/gi, (_, mode, data) => (mode.toLowerCase() === 'b'
      ? decodeBase64(data)
      : decodeQuotedPrintable(data.replace(/_/g, ' '))));
}

function splitMultipart(body, contentType) {
  const match = String(contentType).match(/boundary\s*=\s*(?:"([^"]+)"|'([^']+)'|([^;\s]+))/i);
  if (!match) return [];
  const boundary = match[1] || match[2] || match[3];
  const marker = `--${boundary}`;
  return String(body).split(marker).slice(1)
    .filter((part) => !part.trimStart().startsWith('--'))
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap(decodeMimePart);
}

function decodeMimePart(part) {
  const { header, body } = splitHeaderBody(part.trim().replace(/^\r?\n/, ''));
  const fields = parseMimeHeaderLines(header);
  const transfer = (fields.get('content-transfer-encoding') || '').toLowerCase();
  const rawType = fields.get('content-type') || 'text/plain';
  const type = rawType.toLowerCase();
  const disposition = fields.get('content-disposition') || '';
  if (/^\s*attachment\b/i.test(disposition)
    || /\bfilename\s*=/i.test(disposition)
    || /\bname\s*=/i.test(rawType)) return [];
  if (type.startsWith('multipart/')) return splitMultipart(body, rawType);
  let decoded = transfer === 'base64'
    ? decodeBase64(body)
    : transfer === 'quoted-printable'
      ? decodeQuotedPrintable(body)
      : body;
  if (type.includes('text/html')) decoded = htmlMailToPlainText(decoded);
  return [{ type, text: decoded }];
}

/**
 * Decode a local .eml file into readable text before it is placed in the input
 * box. Citations then point to the exact decoded text the user can inspect.
 * Multipart mail prefers text/plain, supports quoted-printable/base64 bodies,
 * and falls back to a stripped text/html part when no plain part exists.
 */
export function decodeEmlForAnalysis(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  const { header, body } = splitHeaderBody(raw);
  if (!header) return raw;

  const topFields = parseMimeHeaderLines(header);
  const rawType = topFields.get('content-type') || '';
  let messageBody = '';

  if (rawType.toLowerCase().startsWith('multipart/')) {
    const parts = splitMultipart(body, rawType);
    const selected = parts.find((part) => part.type.includes('text/plain') && part.text.trim())
      || parts.find((part) => part.type.includes('text/html') && part.text.trim());
    messageBody = selected?.text || '';
  } else {
    messageBody = decodeMimePart(raw)[0]?.text || '';
  }

  const visibleHeaders = ['from', 'to', 'cc', 'subject', 'date', 'sent', 'reply-to'];
  const safeHeaderLines = [];
  for (const key of visibleHeaders) {
    const value = topFields.get(key);
    if (value) safeHeaderLines.push(`${key[0].toUpperCase()}${key.slice(1)}: ${decodeHeaderWords(value)}`);
  }
  if (!safeHeaderLines.length && !messageBody) return raw;
  return `${safeHeaderLines.join('\n')}\n\n${messageBody.trim()}`;
}
