/**
 * F2 side-by-side original view · F6 inline phrase highlighting ·
 * F14 click-to-locate: every mark carries its exact offsets so citations
 * in the review can jump straight to the phrase in the original.
 */
import { el, escapeHtml } from '../utils/dom.js';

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

  const text = state.analysis.text;
  const intervals = [];

  for (const p of state.analysis.points) {
    if (p.quote) {
      intervals.push({ start: p.quote.start, end: p.quote.end, cls: `mark--${p.status}`, point: p.id });
    }
  }
  for (const v of state.analysis.vagueFlags) {
    intervals.push({ start: v.start, end: v.end, cls: 'mark--vague', point: '' });
  }

  // Sort + merge overlaps so highlights never nest oddly
  intervals.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged = [];
  for (const iv of intervals) {
    const last = merged[merged.length - 1];
    if (last && iv.start < last.end) {
      last.end = Math.max(last.end, iv.end);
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
    html += `<mark class="${iv.cls}" data-s="${iv.start}" data-e="${iv.end}"${dataPoint}>${escapeHtml(text.slice(iv.start, iv.end))}</mark>`;
    cursor = iv.end;
  }
  html += escapeHtml(text.slice(cursor));

  wrap.innerHTML = `
    <div class="orig-doc" tabindex="0" role="region" aria-label="Original request with highlighted citations">
      ${html}
    </div>
    <p class="pane-hint">Highlights: <mark class="mark--confirmed">confirmed</mark> ·
      <mark class="mark--unclear">unclear</mark> ·
      <mark class="mark--vague">vague term</mark> — click any citation in the review to jump here.</p>
  `;
}

/**
 * F14 — Click-to-locate. Shows the original view if the user is editing,
 * scrolls the matching phrase into view and flashes it.
 * Returns true when a matching highlight was found.
 */
export function locateInOriginal(start, end) {
  const wrap = el('original-view');
  if (!wrap) return false;
  if (wrap.hidden) {
    // Switch from the textarea back to the highlighted view
    const editor = el('input-editor');
    if (editor) editor.hidden = true;
    wrap.hidden = false;
    const editBtn = el('btn-edit-original');
    if (editBtn) editBtn.hidden = false;
  }

  const marks = Array.from(wrap.querySelectorAll('mark'));
  const exact = marks.find((m) => Number(m.dataset.s) === start && Number(m.dataset.e) === end);
  const containing = marks.find((m) => Number(m.dataset.s) <= start && Number(m.dataset.e) >= end);
  const mark = exact || containing;
  if (!mark) return false;

  mark.scrollIntoView({ block: 'center', behavior: 'smooth' });
  mark.classList.remove('mark-flash');
  // Force reflow so the animation restarts on repeated clicks
  void mark.offsetWidth;
  mark.classList.add('mark-flash');
  return true;
}
