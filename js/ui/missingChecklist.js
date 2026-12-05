/**
 * F17 missing-decision checklist · F14 — decision citations are clickable
 * and locate the phrase in the original request.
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

  const missing = state.analysis.decisions.filter((d) => d.status === 'missing').length;
  host.appendChild(h('p', 'list-lead',
    missing === 0
      ? 'All core decisions appear to be settled. ✓'
      : `${missing} core decision${missing === 1 ? '' : 's'} not settled — these are the questions to ask first.`));

  for (const d of state.analysis.decisions) {
    const row = h('div', 'decision-row');
    const top = h('div', 'card-head');
    top.appendChild(statusBadge(d.status));
    top.appendChild(span('decision-label', d.label));
    if (d.priority === 'high' && d.status !== 'confirmed') {
      top.appendChild(span('badge badge--prio-high', 'HIGH PRIORITY'));
    }
    row.appendChild(top);

    if (d.status === 'confirmed' && d.quote) {
      const cite = document.createElement('button');
      cite.type = 'button';
      cite.className = 'cite';
      cite.title = 'Click to locate this phrase in the original request';
      cite.textContent = `“${d.quote.text.trim()}”`;
      cite.setAttribute('aria-label', `Locate in original: ${d.quote.text.trim()}`);
      cite.addEventListener('click', () => {
        const ok = locateInOriginal(d.quote.start, d.quote.end);
        if (!ok) showToast('Could not locate the phrase — try re-analysing.');
      });
      row.appendChild(cite);
    } else {
      row.appendChild(h('p', 'card-question', `Ask: ${d.question}`));
      if (d.status === 'unclear' && d.reason) row.appendChild(h('p', 'card-reason', d.reason));
    }
    host.appendChild(row);
  }
}
