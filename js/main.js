/**
 * BriefReady — app bootstrap (Phase 1 + Phase 2).
 * Wires: paste → analyse → review → edit → copy/download/print.
 * All processing stays in the browser (F38). No network calls anywhere.
 */
import { analyse } from './engine/pipeline.js';
import { getState, subscribe, set, undo, pushHistory, historyLength } from './state.js';
import { mountInputPane, setRaw, persistIfEnabled } from './ui/inputPane.js';
import { renderOriginal } from './ui/originalView.js';
import { renderReview, mountFilterBar } from './ui/reviewList.js';
import { renderVague } from './ui/vagueTerms.js';
import { renderDecisions } from './ui/missingChecklist.js';
import { renderBrief } from './ui/briefEditor.js';
import { renderChecklist, mountChecklistForm } from './ui/deliverables.js';
import { renderQuestions, mountToneSelect } from './ui/questionsPanel.js';
import { mountCopyButtons } from './ui/copyExport.js';
import { showToast } from './ui/toast.js';
import { initA11y, focusSection, announce } from './ui/a11y.js';
import { loadDraft } from './utils/storage.js';

function renderAll(state) {
  renderOriginal(state);
  renderReview(state);
  renderVague(state);
  renderDecisions(state);
  renderBrief(state);
  renderChecklist(state);
  renderQuestions(state);
  syncUndoButton();
}

function syncUndoButton() {
  const n = historyLength();
  const btnEl = document.getElementById('btn-undo');
  const count = document.getElementById('undo-count');
  if (btnEl) btnEl.disabled = n === 0;
  if (count) count.textContent = n > 0 ? `${n}/10` : '';
}

function handleAnalyse(raw) {
  if (!raw || !raw.trim()) return;
  const result = analyse(raw);
  if (!result.ok) return;
  // F28 — snapshot the previous analysis so the whole run is undoable
  pushHistory();
  set({ raw, analysis: result });
  persistIfEnabled(); // F37 — only stores when the user opted in
  showToast(`Analysed: ${result.points.length} points · ${result.clarity}% clarity`);
  announce(`Analysis complete. ${result.points.length} points found. Clarity ${result.clarity} percent.`);
  focusSection('h-review');
}

function boot() {
  mountInputPane({ analyse: handleAnalyse });
  mountChecklistForm();
  mountFilterBar();
  mountToneSelect();
  mountCopyButtons(getState);
  subscribe(renderAll);

  // F28 — undo
  document.getElementById('btn-undo').addEventListener('click', () => {
    if (undo()) {
      showToast('↩ Restored previous state.');
      announce('Previous state restored.');
    }
  });

  // F39 — keyboard shortcuts + a11y audit
  initA11y({
    onAnalyseShortcut: () => handleAnalyse(document.getElementById('request-input').value),
  });

  // F37 — restore an opt-in saved draft on load
  const draft = loadDraft();
  if (draft) {
    setRaw(draft.raw);
    set({ raw: draft.raw, analysis: draft.analysis });
    showToast('Restored your auto-saved draft (auto-save is ON).');
  }

  renderAll(getState());
}

boot();
