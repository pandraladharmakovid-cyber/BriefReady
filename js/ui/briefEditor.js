/**
 * F21 draft brief (confirmed only) · F22 To-be-confirmed placeholders ·
 * F23 inline editing (edits tagged "Edited by you", never overwritten by
 * rebuilds) · F27 definition of done · F28 — one undo snapshot per focus
 * session so typing is a single undoable edit.
 */
import { el, clear, h, span } from '../utils/dom.js';
import { updateBriefField, pushHistory, getState } from '../state.js';

export function renderBrief(state) {
  const host = el('brief-editor');
  clear(host);

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'Your draft brief is generated here — only from what the client actually stated.'));
    return;
  }

  host.appendChild(h('p', 'list-lead', 'Draft brief · built only from verified “Confirmed” details. Edit any field directly.'));

  for (const f of state.analysis.brief.fields) {
    const wrap = h('div', 'brief-field');
    const head = h('div', 'brief-field-head');
    const label = document.createElement('label');
    label.className = 'brief-label';
    const inputId = `brief-field-${f.id}`;
    label.setAttribute('for', inputId);
    label.textContent = f.label;
    head.appendChild(label);

    const tags = h('span', 'brief-tags');
    if (f.conflictIds && f.conflictIds.length) {
      tags.appendChild(span('badge badge--conflict', '⚠ Contradiction — confirm first'));
    }
    if (f.status === 'tbc') tags.appendChild(span('badge badge--tbc', 'To be confirmed'));
    if (f.edited) tags.appendChild(span('badge badge--user', '✎ Edited by you'));
    if (f.source === 'user' && !f.edited) tags.appendChild(span('badge badge--user', '✎ From your confirmation'));
    if (f.source === 'reply' && !f.edited) tags.appendChild(span('badge badge--reply', '💬 Settled by client reply'));
    head.appendChild(tags);
    wrap.appendChild(head);

    const input = document.createElement('textarea');
    input.id = inputId;
    input.className = 'brief-input';
    input.rows = f.id === 'deliverables' || f.id === 'features' ? 2 : 1;
    input.value = f.value || '';
    input.placeholder = 'To be confirmed';
    input.setAttribute('aria-label', `${f.label} — editable brief field`);
    if (f.status === 'tbc' && !f.value) input.classList.add('brief-input--tbc');

    // F28 — one history snapshot per focus session (typing = one undo step)
    let snapshotted = false;
    input.addEventListener('focus', () => {
      if (!snapshotted) {
        pushHistory();
        snapshotted = true;
      }
    });
    input.addEventListener('blur', () => {
      snapshotted = false;
    });

    input.addEventListener('input', () => {
      updateBriefField(f.id, input.value);
      const isEmpty = !input.value.trim();
      input.classList.toggle('brief-input--tbc', isEmpty);
      const tagHost = head.querySelector('.brief-tags');

      let userTag = tagHost.querySelector('.badge--user');
      if (input.value.trim() && !userTag) {
        userTag = span('badge badge--user', '✎ Edited by you');
        tagHost.appendChild(userTag);
      } else if (!input.value.trim() && userTag) {
        userTag.remove();
      }

      const conflictTag = tagHost.querySelector('.badge--conflict');
      if (!isEmpty && conflictTag) conflictTag.remove();

      const tbcTag = tagHost.querySelector('.badge--tbc');
      if (isEmpty && !tbcTag) tagHost.appendChild(span('badge badge--tbc', 'To be confirmed'));
      if (!isEmpty && tbcTag) tbcTag.remove();
    });

    wrap.appendChild(input);
    host.appendChild(wrap);
  }

  host.appendChild(h('p', 'disclaimer', state.analysis.brief.disclaimer));
}

/** Re-render from the live store (used by undo). */
export function rerenderBrief() {
  renderBrief(getState());
}
