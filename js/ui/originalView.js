/**
 * F2 side-by-side original view · F6 inline phrase highlighting ·
 * F14 click-to-locate: every mark carries its exact offsets (and message index
 * when client replies are integrated) so 100% of citations in points, vague
 * terms, core decisions, contradictions, and replies jump straight to the phrase.
 */
import { el, escapeHtml } from '../utils/dom.js';

function buildHighlightedHtml(text, rawIntervals, replyNum = 0) {
  const valid = rawIntervals.filter(
    (iv) => Number.isInteger(iv.start) && Number.isInteger(iv.end)
      && iv.start >= 0 && iv.end <= text.length && iv.end > iv.start
  );

  // Sort by start asc, then end desc; merge overlapping spans while keeping highest-priority class
  const rank = { 'mark--conflict': 4, 'mark--confirmed': 3, 'mark--unclear': 2, 'mark--vague': 1 };
  valid.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged = [];
  for (const iv of valid) {
    const last = merged[merged.length - 1];
    if (last && iv.start < last.end) {
      last.end = Math.max(last.end, iv.end);
      if ((rank[iv.cls] || 0) > (rank[last.cls] || 0)) last.cls = iv.cls;
    } else {
      merged.push({ ...iv });
    }
  }

  let html = '';
  let cursor = 0;
  for (const iv of merged) {
    if (iv.start < cursor) continue;
    html += escapeHtml(text.slice(cursor, iv.start));
    const dataPoint = iv.point ? ` data-point="${escapeHtml(iv.point)}"` : '';
    html += `<mark class="${iv.cls}" data-reply="${replyNum}" data-s="${iv.start}" data-e="${iv.end}"${dataPoint}>${escapeHtml(text.slice(iv.start, iv.end))}</mark>`;
    cursor = iv.end;
  }
  html += escapeHtml(text.slice(cursor));
  return html;
}

export function renderOriginal(state) {
  const wrap = el('original-view');
  const editor = el('input-editor');
  const editBtn = el('btn-edit-original');

  if (!state.analysis) {
    wrap.hidden = true;
    editor.hidden = false;
    editBtn.hidden = true;
    return;
  }

  editor.hidden = true;
  wrap.hidden = false;
  editBtn.hidden = false;

  const { text, points, vagueFlags, decisions, contradictions = [], thread = [], chat = {} } = state.analysis;
  const initialIntervals = [];

  for (const p of points) {
    if (p.quote && !p.replyIndex) {
      initialIntervals.push({
        start: p.quote.start,
        end: p.quote.end,
        cls: `mark--${p.status === 'confirmed' ? 'confirmed' : 'unclear'}`,
        point: p.id,
      });
    }
  }
  for (const d of decisions) {
    if (d.quote && !d.replyIndex) {
      initialIntervals.push({
        start: d.quote.start,
        end: d.quote.end,
        cls: `mark--${d.status === 'confirmed' ? 'confirmed' : 'unclear'}`,
        point: `decision-${d.id}`,
      });
    }
  }
  for (const v of vagueFlags) {
    initialIntervals.push({ start: v.start, end: v.end, cls: 'mark--vague', point: '' });
  }
  for (const c of contradictions) {
    if (!c.resolved) {
      if (c.quoteA) initialIntervals.push({ start: c.quoteA.start, end: c.quoteA.end, cls: 'mark--conflict', point: c.id });
      if (c.quoteB) initialIntervals.push({ start: c.quoteB.start, end: c.quoteB.end, cls: 'mark--conflict', point: c.id });
    }
  }

  const replies = thread.filter((m) => m.role === 'reply');
  let bodyHtml = '';
  if (replies.length > 0) {
    bodyHtml += '<div class="thread-msg-head">Message #1 · Initial client request</div>';
  }
  bodyHtml += `<div>${buildHighlightedHtml(text, initialIntervals, 0)}</div>`;

  for (const rep of replies) {
    const repNum = rep.replyNumber || 1;
    const repIntervals = [];
    for (const p of points) {
      if (p.quote && p.replyIndex === repNum) {
        repIntervals.push({
          start: p.quote.start,
          end: p.quote.end,
          cls: `mark--${p.status === 'confirmed' ? 'confirmed' : 'unclear'}`,
          point: p.id,
        });
      }
    }
    for (const d of decisions) {
      if (d.quote && d.replyIndex === repNum) {
        repIntervals.push({
          start: d.quote.start,
          end: d.quote.end,
          cls: `mark--${d.status === 'confirmed' ? 'confirmed' : 'unclear'}`,
          point: `decision-${d.id}`,
        });
      }
    }
    bodyHtml += `<div class="thread-msg-head">${escapeHtml(rep.label)}</div>`;
    bodyHtml += `<div>${buildHighlightedHtml(rep.text, repIntervals, repNum)}</div>`;
  }

  const intakeNotes = [];
  const clientNames = [...new Set((chat.turns || []).filter((t) => t.speakerRole === 'client').map((t) => t.speaker))];
  const builderNames = [...new Set((chat.turns || []).filter((t) => t.speakerRole === 'builder').map((t) => t.speaker))];
  if (chat.isEmail) {
    intakeNotes.push(`Email intake: ${chat.emailHeaderLineCount || 0} header lines, ${chat.quotedLineCount || 0} quoted-reply lines, and ${chat.signatureLineCount || 0} signature lines excluded.`);
  }
  if (chat.isChatLog) {
    const who = clientNames.length ? ` (${clientNames.map(escapeHtml).join(', ')})` : '';
    intakeNotes.push(`${chat.clientTurnCount || 0} client turn(s) included${who}; ${chat.builderTurnCount || 0} freelancer/builder turn(s) and ${chat.unassignedTurnCount || 0} unassigned turn(s) excluded from client-confirmed scope.`);
    if (chat.hasAmbiguousSpeakers) intakeNotes.push('Some named speakers had no role label; only the first unlabelled speaker was treated as the client. Add “(client)” / “(freelancer)” labels to remove ambiguity.');
    if (builderNames.length) intakeNotes.push(`Excluded speaker(s): ${builderNames.map(escapeHtml).join(', ')}.`);
  }
  const intakeSummary = intakeNotes.length
    ? `<p class="intake-summary" role="note">${intakeNotes.join(' ')}</p>`
    : '';

  wrap.innerHTML = `
    ${intakeSummary}
    <div class="orig-doc" tabindex="0" role="region" aria-label="Original request with highlighted citations">
      ${bodyHtml}
    </div>
    <p class="pane-hint">Highlights: <mark class="mark--confirmed">confirmed</mark> ·
      <mark class="mark--unclear">unclear</mark> ·
      <mark class="mark--vague">vague term</mark> ·
      <mark class="mark--conflict">conflict</mark> — click any citation in the review to jump here.</p>
  `;
}

/**
 * F14 — Click-to-locate. Shows the original view if the user is editing,
 * scrolls the matching phrase into view and flashes it.
 * Returns true when a matching highlight was found.
 */
export function locateInOriginal(start, end, replyIndex = 0) {
  const wrap = el('original-view');
  if (!wrap) return false;
  if (wrap.hidden) {
    const editor = el('input-editor');
    if (editor) editor.hidden = true;
    wrap.hidden = false;
    const editBtn = el('btn-edit-original');
    if (editBtn) editBtn.hidden = false;
  }

  const targetReply = Number(replyIndex) || 0;
  const marks = Array.from(wrap.querySelectorAll('mark'))
    .filter((m) => Number(m.dataset.reply || 0) === targetReply);

  const exact = marks.find((m) => Number(m.dataset.s) === start && Number(m.dataset.e) === end);
  const containing = marks.find((m) => Number(m.dataset.s) <= start && Number(m.dataset.e) >= end);
  const overlapping = marks.find((m) => Number(m.dataset.s) < end && Number(m.dataset.e) > start);
  const mark = exact || containing || overlapping;
  if (!mark) return false;

  mark.scrollIntoView({ block: 'center', behavior: 'smooth' });
  mark.classList.remove('mark-flash');
  void mark.offsetWidth;
  mark.classList.add('mark-flash');
  return true;
}
