/**
 * F12 three-status labelling with cited phrases · F14 clickable citations ·
 * F19 clarity score display (formula shown) · F20 filter by status ·
 * F26 reclassification ("Confirmed by user", visibly distinct).
 */
import { el, clear, h, span, statusBadge, btn } from '../utils/dom.js';
import { set, getState, reclassifyPoint, revertPoint } from '../state.js';
import { locateInOriginal } from './originalView.js';
import { showToast } from './toast.js';

const CAT_LABEL = {
  deliverable: 'Deliverable',
  feature: 'Feature',
  constraint: 'Constraint',
  date: 'Date / deadline',
  responsibility: 'Responsibility',
};

const PRIO_LABEL = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };

export function renderReview(state) {
  const host = el('review-list');
  const summary = el('review-summary');
  const clarityBox = el('clarity-box');
  const filterBar = el('filter-bar');
  clear(host);
  clear(summary);

  if (!state.analysis) {
    clarityBox.hidden = true;
    filterBar.hidden = true;
    host.appendChild(h('p', 'pane-hint', 'Paste a request on the left and press “Analyse request”. Your original wording stays visible beside the review.'));
    syncFilterButtons(state.filter);
    return;
  }

  filterBar.hidden = false;
  syncFilterButtons(state.filter);

  const { points, vagueFlags, decisions, clarity, contradictions = [] } = state.analysis;

  // F19 — clarity score with visible formula
  clarityBox.hidden = false;
  el('clarity-value').textContent = `${clarity}%`;
  el('clarity-fill').style.width = `${clarity}%`;
  el('clarity-fill').setAttribute('data-level', clarity >= 70 ? 'good' : clarity >= 40 ? 'mid' : 'low');
  const formulaEl = el('clarity-formula');
  if (formulaEl) {
    const confirmedDecs = decisions.filter((d) => d.status === 'confirmed').length;
    formulaEl.textContent = `Heuristic formula: ${confirmedDecs} confirmed ÷ ${decisions.length} rubric decisions checked.`;
  }

  const counts = { confirmed: 0, unclear: 0, missing: 0 };
  points.forEach((p) => { counts[p.status] = (counts[p.status] || 0) + 1; });
  decisions.forEach((d) => { counts[d.status] = (counts[d.status] || 0) + 1; });

  const openConflicts = contradictions.filter((c) => !c.resolved).length;
  const chips = [
    { cls: 'chip-count chip-count--confirmed', text: `✓ ${counts.confirmed} Confirmed` },
    { cls: 'chip-count chip-count--unclear', text: `? ${counts.unclear} Unclear` },
    { cls: 'chip-count chip-count--missing', text: `✗ ${counts.missing} Missing` },
    { cls: 'chip-count', text: `◆ ${vagueFlags.length} vague terms` },
  ];
  if (openConflicts > 0) {
    chips.push({ cls: 'chip-count chip-count--conflict', text: `⚠ ${openConflicts} conflict${openConflicts === 1 ? '' : 's'}` });
  }
  chips.forEach((c) => summary.appendChild(span(c.cls, c.text)));

  const visible = state.filter === 'all' ? points : points.filter((p) => p.status === state.filter);

  if (!points.length) {
    host.appendChild(h('p', 'pane-hint', 'No explicit requirements were found in this request — that itself is important: see the missing decisions below.'));
    return;
  }
  if (!visible.length) {
    host.appendChild(h('p', 'pane-hint', `No points with status “${PRIO_LABEL[state.filter] || state.filter}”.`));
    return;
  }

  for (const p of visible) {
    const card = h('article', 'card');
    const head = h('div', 'card-head');
    head.appendChild(statusBadge(p.status));
    head.appendChild(span('cat-tag', CAT_LABEL[p.category] || p.category));
    if (p.source === 'user') head.appendChild(span('badge badge--user', '✎ Confirmed by you'));
    if (p.source === 'reply') head.appendChild(span('badge badge--reply', `💬 ${p.replyLabel || 'Client reply'}`));
    card.appendChild(head);
    card.appendChild(h('p', 'card-title', p.label));

    if (p.quote && p.quote.text) {
      // F14 — the citation itself is a button that locates the phrase
      const cite = document.createElement('button');
      cite.type = 'button';
      cite.className = 'cite';
      cite.title = 'Click to locate this phrase in the original message';
      cite.textContent = `“${p.quote.text.trim()}”`;
      cite.setAttribute('aria-label', `Locate in original: ${p.quote.text.trim()}`);
      cite.addEventListener('click', () => {
        const ok = locateInOriginal(p.quote.start, p.quote.end, p.replyIndex || 0);
        if (!ok) showToast('Could not locate the phrase — try re-analysing.');
      });
      card.appendChild(cite);
    }
    if (p.status === 'unclear' && p.reason) {
      card.appendChild(h('p', 'card-reason', p.reason));
    }

    // F26 — reclassification controls
    const actions = h('div', 'point-actions');
    if (p.source === 'user' && p.origStatus && p.origStatus !== p.status) {
      actions.appendChild(btn(`↩ Revert to ${PRIO_LABEL[p.origStatus]}`, 'btn btn-ghost btn-small', () => {
        revertPoint(p.id);
        renderReview(getState());
        refreshAfterReclassify();
        showToast('Reverted to the client-status classification.');
      }));
    } else {
      if (p.status !== 'confirmed') {
        actions.appendChild(btn('✓ Confirm by you', 'btn btn-small', () => {
          reclassifyPoint(p.id, 'confirmed');
          renderReview(getState());
          refreshAfterReclassify();
          showToast('Marked “Confirmed by you” — kept distinct from client-confirmed.');
        }));
      }
      if (p.status === 'confirmed' && p.source !== 'user') {
        actions.appendChild(btn('? Move to unclear', 'btn btn-ghost btn-small', () => {
          reclassifyPoint(p.id, 'unclear');
          renderReview(getState());
          refreshAfterReclassify();
          showToast('Moved to Unclear — brief updated.');
        }));
      }
    }
    if (actions.children.length) card.appendChild(actions);

    host.appendChild(card);
  }
}

/** Re-render the sections that depend on statuses after a reclassification. */
function refreshAfterReclassify() {
  const s = getState();
  import('./originalView.js').then((m) => m.renderOriginal(s));
  import('./briefEditor.js').then((m) => m.renderBrief(s));
  import('./deliverables.js').then((m) => m.renderChecklist(s));
  import('./missingChecklist.js').then((m) => m.renderDecisions(s));
  import('./powerSuite.js').then((m) => m.renderPowerSuite(s));
}

export function syncFilterButtons(active) {
  document.querySelectorAll('.filter-btn').forEach((b) => {
    const on = b.dataset.filter === active;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

/** F20 — filter bar wiring (called once from main.js). */
export function mountFilterBar() {
  el('filter-bar').addEventListener('click', (e) => {
    const b = e.target.closest('.filter-btn');
    if (!b) return;
    set({ filter: b.dataset.filter }, { silent: true });
    syncFilterButtons(b.dataset.filter);
    renderReview(getState());
  });
}
