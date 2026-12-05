/**
 * Round 3 Module #1 — Contradiction & Conflict Radar UI.
 * Renders conflict cards with BOTH verified quotes clickable to locate in
 * the original request, and clearly labels when a contradiction holds back a
 * brief section as "To be confirmed".
 */
import { el, clear, h, span } from '../utils/dom.js';
import { locateInOriginal } from './originalView.js';
import { showToast } from './toast.js';

function buildQuoteButton(quote) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'cite cite--conflict';
  b.title = 'Click to locate this phrase in the original request';
  b.textContent = `“${quote.text.trim()}”`;
  b.setAttribute('aria-label', `Locate conflict quote in original: ${quote.text.trim()}`);
  b.addEventListener('click', () => {
    const ok = locateInOriginal(quote.start, quote.end, 0);
    if (!ok) showToast('Could not locate the phrase — try re-analysing.');
  });
  return b;
}

export function renderConflicts(state) {
  const section = el('conflicts-section');
  const list = el('conflicts-list');
  if (!section || !list) return;
  clear(list);

  const conflicts = (state.analysis && state.analysis.contradictions) || [];
  if (!state.analysis || !conflicts.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  for (const c of conflicts) {
    const card = h(
      'article',
      c.resolved ? 'card card--conflict card--conflict-resolved' : 'card card--conflict'
    );

    const head = h('div', 'card-head');
    if (c.resolved) {
      head.appendChild(span('badge badge--confirmed', `✓ Resolved in reply #${c.resolvedByReply}`));
    } else {
      head.appendChild(span('badge badge--conflict', '⚠ Contradiction'));
      if (c.blocksBrief) {
        head.appendChild(span('badge badge--tbc', 'Forces To be confirmed'));
      }
    }
    card.appendChild(head);

    card.appendChild(h('p', 'card-title', c.title));
    card.appendChild(h('p', 'card-reason', c.explanation));

    const quotesRow = h('div', 'dual-quotes');
    if (c.quoteA) quotesRow.appendChild(buildQuoteButton(c.quoteA));
    if (c.quoteB) quotesRow.appendChild(buildQuoteButton(c.quoteB));
    card.appendChild(quotesRow);

    if (!c.resolved && c.question) {
      card.appendChild(h('p', 'card-question', `Ask: ${c.question}`));
    }

    list.appendChild(card);
  }
}
