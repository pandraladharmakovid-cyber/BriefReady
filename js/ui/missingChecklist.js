/**
 * F17 missing-decision checklist · F14 — BOTH confirmed and unclear decision
 * citations are clickable and locate the exact phrase in the client's message.
 */
import { el, clear, h, span, statusBadge } from '../utils/dom.js';
import { locateInOriginal } from './originalView.js';
import { showToast } from './toast.js';

export function renderDecisions(state) {
  const host = el('decisions-list');
  clear(host);

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'After analysing, this shows which core decisions your request does — and does not — settle.'));
    return;
  }

  const unsettled = state.analysis.decisions.filter((d) => d.status !== 'confirmed').length;
  host.appendChild(h('p', 'list-lead',
    unsettled === 0
      ? 'All rubric decisions are settled with verified quotes. ✓'
      : `${unsettled} decision${unsettled === 1 ? '' : 's'} not yet confirmed — clarify these before work starts.`));

  for (const d of state.analysis.decisions) {
    const row = h('div', 'decision-row');
    const top = h('div', 'card-head');
    top.appendChild(statusBadge(d.status));
    top.appendChild(span('decision-label', d.label));
    if (d.isTemplate) top.appendChild(span('cat-tag', 'Template'));
    if (d.source === 'reply') top.appendChild(span('badge badge--reply', `💬 ${d.replyLabel || 'Client reply'}`));
    if (d.source === 'user') top.appendChild(span('badge badge--user', '✎ Confirmed by you'));
    if (d.priority === 'high' && d.status !== 'confirmed') {
      top.appendChild(span('badge badge--prio-high', 'HIGH PRIORITY'));
    }
    row.appendChild(top);

    if (d.quote && d.quote.text) {
      const cite = document.createElement('button');
      cite.type = 'button';
      cite.className = 'cite';
      cite.title = 'Click to locate this phrase in the original message';
      cite.textContent = `“${d.quote.text.trim()}”`;
      cite.setAttribute('aria-label', `Locate in original: ${d.quote.text.trim()}`);
      cite.addEventListener('click', () => {
        const ok = locateInOriginal(d.quote.start, d.quote.end, d.replyIndex || 0);
        if (!ok) showToast('Could not locate the phrase — try re-analysing.');
      });
      row.appendChild(cite);
    }

    if (d.status !== 'confirmed') {
      if (d.status === 'unclear' && d.reason) row.appendChild(h('p', 'card-reason', d.reason));
      row.appendChild(h('p', 'card-question', `Ask: ${d.question}`));
    }
    host.appendChild(row);
  }
}
