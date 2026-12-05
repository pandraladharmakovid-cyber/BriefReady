/**
 * Round 3 Module #2 — Project-Type Brief Templates UI.
 * Lets the user choose a project lens (General / Website / App / Branding / Content).
 * Templates only add unsettled checks and questions — never guessed facts.
 */
import { el } from '../utils/dom.js';
import { PROJECT_TEMPLATES, getTemplateById } from '../data/templates.js';
import { getState, set } from '../state.js';

export function mountTemplatePicker({ onTemplateChange }) {
  const select = el('template-select');
  const desc = el('template-desc');
  if (!select) return;

  select.innerHTML = '';
  for (const tpl of PROJECT_TEMPLATES) {
    const opt = document.createElement('option');
    opt.value = tpl.id;
    opt.textContent = tpl.label;
    select.appendChild(opt);
  }

  const syncDesc = (id) => {
    const t = getTemplateById(id);
    select.value = t.id;
    if (desc) desc.textContent = t.description;
  };

  syncDesc(getState().templateId || 'general');

  select.addEventListener('change', () => {
    const nextId = select.value;
    set({ templateId: nextId }, { silent: true });
    syncDesc(nextId);
    if (onTemplateChange) onTemplateChange(nextId);
  });
}
