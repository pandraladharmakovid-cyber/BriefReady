/**
 * F19 — Brief Clarity Score UI controller.
 * Displays the heuristic readiness percentage alongside its exact transparent
 * formula (confirmed rubric decisions ÷ total rubric decisions checked) so
 * users never mistake it for a black-box AI confidence score.
 */
import { el } from '../utils/dom.js';

export function renderClarityScore(state) {
  const clarityBox = el('clarity-box');
  if (!clarityBox) return;

  if (!state || !state.analysis) {
    clarityBox.hidden = true;
    return;
  }

  const { clarity, decisions = [] } = state.analysis;
  clarityBox.hidden = false;

  const valueEl = el('clarity-value');
  if (valueEl) valueEl.textContent = `${clarity}%`;

  const fillEl = el('clarity-fill');
  if (fillEl) {
    fillEl.style.width = `${clarity}%`;
    fillEl.setAttribute('data-level', clarity >= 70 ? 'good' : clarity >= 40 ? 'mid' : 'low');
  }

  const formulaEl = el('clarity-formula');
  if (formulaEl) {
    const confirmedCount = decisions.filter((d) => d.status === 'confirmed').length;
    formulaEl.textContent = `Heuristic formula: ${confirmedCount} confirmed ÷ ${decisions.length} rubric decisions checked.`;
  }
}
