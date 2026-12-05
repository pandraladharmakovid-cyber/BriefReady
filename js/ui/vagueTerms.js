/**
 * F15 vague-term flagging · F16 why-it-matters explanations ·
 * F14 — flagged terms locate their first occurrence in the original.
 */
import { el, clear, h, span } from '../utils/dom.js';
import { locateInOriginal } from './originalView.js';
import { showToast } from './toast.js';

export function renderVague(state) {
  const host = el('vague-list');
  const section = el('vague-section');
  clear(host);

  if (!state.analysis) {
    section.hidden = true;
    return;
  }
  section.hidden = false;

  const { vagueFlags } = state.analysis;
  if (!vagueFlags.length) {
    host.appendChild(h('p', 'pane-hint', 'No vague terms found — unusually precise request.'));
    return;
  }

  // One card per unique term (first occurrence), with a count if repeated
  const byTerm = new Map();
  for (const v of vagueFlags) {
    const key = v.canonical || v.term.toLowerCase();
    if (byTerm.has(key)) byTerm.get(key).count += 1;
    else byTerm.set(key, { ...v, count: 1 });
  }

  for (const v of byTerm.values()) {
    const card = h('article', 'card card--vague');
    const head = h('div', 'card-head');

    const termBtn = document.createElement('button');
    termBtn.type = 'button';
    termBtn.className = 'vague-term';
    termBtn.textContent = `“${v.term}”`;
    termBtn.title = 'Click to locate this term in the original request';
    termBtn.setAttribute('aria-label', `Locate vague term in original: ${v.term}`);
    termBtn.addEventListener('click', () => {
      const ok = locateInOriginal(v.start, v.end);
      if (!ok) showToast('Could not locate the phrase — try re-analysing.');
    });
    head.appendChild(termBtn);

    if (v.count > 1) head.appendChild(span('cat-tag', `×${v.count}`));
    head.appendChild(span(`badge badge--prio-${v.priority}`, v.priority.toUpperCase()));
    card.appendChild(head);
    card.appendChild(h('p', 'card-reason', v.reason));
    card.appendChild(h('p', 'card-question', `Ask: ${v.question}`));
    host.appendChild(card);
  }
}
