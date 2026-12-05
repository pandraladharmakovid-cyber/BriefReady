/**
 * F29 prioritised questions · F30 edit / reorder / delete ·
 * F33 tone selector (applies to copy & download).
 */
import { el, clear, h, span, btn } from '../utils/dom.js';
import {
  getState, set, pushHistory, editQuestion, moveQuestion, removeQuestion,
} from '../state.js';
import { showToast } from './toast.js';

const PRIO_LABEL = { high: 'HIGH', medium: 'MEDIUM', low: 'LOW' };

export function renderQuestions(state) {
  const host = el('questions-list');
  clear(host);

  if (!state.analysis || !state.analysis.questions.length) {
    host.appendChild(h('p', 'pane-hint', 'A short, prioritised list of questions to send your client appears here.'));
    return;
  }

  const questions = state.analysis.questions;
  host.appendChild(h('p', 'list-lead', `${questions.length} question${questions.length === 1 ? '' : 's'} · highest value first`));

  const list = h('ol', 'questions');
  for (const q of questions) {
    const li = h('li', 'question-item');

    li.appendChild(span(`badge badge--prio-${q.priority}`, PRIO_LABEL[q.priority] || q.priority.toUpperCase()));

    // F30 — editable question text (one undo snapshot per focus session)
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'q-edit';
    input.value = q.text;
    input.setAttribute('aria-label', `Edit question ${q.text.slice(0, 40)}`);
    let snapshotted = false;
    input.addEventListener('focus', () => {
      if (!snapshotted) {
        pushHistory();
        snapshotted = true;
      }
    });
    input.addEventListener('blur', () => {
      snapshotted = false;
      renderQuestions(getState());
    });
    input.addEventListener('input', () => editQuestion(q.id, input.value));
    li.appendChild(input);

    // F30 — reorder up/down + delete
    const controls = h('div', 'q-controls');
    const up = btn('↑', 'btn btn-small btn-icon', () => {
      moveQuestion(q.id, -1);
      renderQuestions(getState());
      announceMove(q, 'up');
    });
    up.setAttribute('aria-label', `Move question up: ${q.text.slice(0, 40)}`);
    const down = btn('↓', 'btn btn-small btn-icon', () => {
      moveQuestion(q.id, 1);
      renderQuestions(getState());
      announceMove(q, 'down');
    });
    down.setAttribute('aria-label', `Move question down: ${q.text.slice(0, 40)}`);
    const del = btn('✕', 'btn btn-small btn-icon', () => {
      removeQuestion(q.id);
      renderQuestions(getState());
      showToast('Question removed — ↩ Undo can restore it.');
    });
    del.setAttribute('aria-label', `Delete question: ${q.text.slice(0, 40)}`);
    controls.appendChild(up);
    controls.appendChild(down);
    controls.appendChild(del);
    li.appendChild(controls);

    list.appendChild(li);
  }
  host.appendChild(list);
}

function announceMove(q, dir) {
  showToast(`Question moved ${dir}.`);
}

/** F33 — tone selector wiring (called once from main.js). */
export function mountToneSelect() {
  const select = el('tone-select');
  select.value = getState().tone || 'chat';
  select.addEventListener('change', () => {
    set({ tone: select.value }, { silent: true });
    showToast(`Tone: ${select.options[select.selectedIndex].text} — applies to copy & download.`);
  });
}
