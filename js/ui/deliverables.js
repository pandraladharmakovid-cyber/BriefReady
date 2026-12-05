/**
 * F24 — Deliverables checklist generator (confirmed deliverables → checkable items).
 * F25 — Add / remove checklist items (user additions are tagged as yours).
 */
import { el, clear, h, span, btn } from '../utils/dom.js';
import { getState, toggleChecklistItem, addChecklistItem, removeChecklistItem } from '../state.js';

export function renderChecklist(state) {
  const host = el('deliverables-list');
  clear(host);

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'Confirmed deliverables become a checklist you can tick off with the client.'));
    return;
  }

  const items = state.analysis.checklist;
  if (!items.length) {
    host.appendChild(h('p', 'pane-hint', 'No confirmed deliverables yet — items appear here once the request states them clearly.'));
    return;
  }

  const list = h('ul', 'checklist');
  for (const item of items) {
    const li = h('li', 'checklist-item');
    if (item.done) li.classList.add('checklist-item--done');

    const label = h('label', 'checklist-label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = item.done;
    box.setAttribute('aria-label', `Mark "${item.label}" as done`);
    box.addEventListener('change', () => {
      toggleChecklistItem(item.id);
      li.classList.toggle('checklist-item--done', box.checked);
      updateProgress(state);
    });
    label.appendChild(box);
    label.appendChild(span('checklist-text', item.label));
    if (item.source === 'user') label.appendChild(span('badge badge--user', '✎ added by you'));
    if (item.source === 'reply') label.appendChild(span('badge badge--reply', '💬 client reply'));
    li.appendChild(label);

    li.appendChild(btn('Remove', 'btn btn-ghost btn-small', () => {
      removeChecklistItem(item.id);
      renderChecklist(getState());
    }));
    list.appendChild(li);
  }
  host.appendChild(list);

  const progress = h('span', 'checklist-progress');
  progress.id = 'checklist-progress';
  host.appendChild(progress);
  updateProgress(state);
}

function updateProgress(state) {
  const node = document.getElementById('checklist-progress');
  if (!node || !state.analysis) return;
  const items = state.analysis.checklist;
  const done = items.filter((i) => i.done).length;
  node.textContent = `${done} of ${items.length} done`;
}

export function mountChecklistForm() {
  const form = el('checklist-form');
  const input = el('checklist-input');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    addChecklistItem(input.value);
    input.value = '';
    renderChecklist(getState());
  });
}
