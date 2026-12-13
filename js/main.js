/**
 * BriefReady — app bootstrap (Phase 1 + Phase 2 + S-Tier & Round-3 Suite).
 * Wires: paste → analyse → review (with Contradiction Radar) → edit →
 * copy/download/print + Live Proof, Scope-Creep Detector, Client Reply
 * Integrator, and Zero-Server Shareable URL Hash.
 * All processing stays in the browser (F38). No network calls anywhere.
 */
import { mountHandoff, renderHandoff } from './ui/handoff.js';
import { getTemplateById } from './data/templates.js';
import { onDraftEdit } from './state.js';
import { analyse } from './engine/pipeline.js';
import { getState, subscribe, set, undo, pushHistory, historyLength } from './state.js';
import { mountInputPane, setRaw, persistIfEnabled } from './ui/inputPane.js';
import { mountTemplatePicker } from './ui/templatePicker.js';
import { renderOriginal } from './ui/originalView.js';
import { renderReview, mountFilterBar } from './ui/reviewList.js';
import { renderConflicts } from './ui/conflictsPanel.js';
import { renderVague } from './ui/vagueTerms.js';
import { renderDecisions } from './ui/missingChecklist.js';
import { renderBrief } from './ui/briefEditor.js';
import { renderChecklist, mountChecklistForm } from './ui/deliverables.js';
import { renderQuestions, mountToneSelect } from './ui/questionsPanel.js';
import { mountCopyButtons } from './ui/copyExport.js';
import { mountPowerSuite, renderPowerSuite } from './ui/powerSuite.js';
import { showToast } from './ui/toast.js';
import { initA11y, focusSection, announce } from './ui/a11y.js';
import { loadDraft } from './utils/storage.js';

function renderAll(state) {
  renderHandoff(state);
  document.getElementById('template-select').value = state.templateId;
  document.getElementById('template-desc').textContent = getTemplateById(state.templateId).description;
  renderOriginal(state);
  renderReview(state);
  renderConflicts(state);
  renderVague(state);
  renderDecisions(state);
  renderBrief(state);
  renderChecklist(state);
  renderQuestions(state);
  renderPowerSuite(state);
  syncUndoButton();
}

function syncUndoButton() {
  const n = historyLength();
  const btnEl = document.getElementById('btn-undo');
  const count = document.getElementById('undo-count');
  if (btnEl) btnEl.disabled = n === 0;
  if (count) count.textContent = n > 0 ? `${n}/10` : '';
}

function handleAnalyse(raw, opts = {}) {
  if (!raw || !raw.trim()) return;
  if (raw.length > 30000) return showToast('Split the request into sections of 30,000 characters or fewer.');
  const templateId = opts.templateId || getState().templateId || 'general';
  const playbook = opts.playbook || getState().playbook;
  const previous = getState().analysis;
  if (previous?.text === raw && previous.templateId === templateId &&
      JSON.stringify(previous.playbook) === JSON.stringify(playbook)) {
    renderOriginal(getState());
    return showToast('Already analysed. Your edits are unchanged.');
  }
  const result = analyse(raw, { templateId, playbook });
  if (!result.ok) return;
  // F28 — snapshot the previous analysis so the whole run is undoable
  pushHistory();
  set({ raw, templateId, analysis: result, scopeDelta: null });
  persistIfEnabled(); // F37 — only stores when the user opted in
  const conflictNote = result.contradictions.length
    ? ` · ${result.contradictions.length} conflict${result.contradictions.length === 1 ? '' : 's'}`
    : '';
  showToast(`Analysed: ${result.points.length} points · ${result.clarity}% clarity${conflictNote}`);
  announce(`Analysis complete. ${result.points.length} points found. Clarity ${result.clarity} percent.`);
  if (!opts.keepFocus) focusSection('h-review');
}

function boot() {
  mountInputPane({ analyse: handleAnalyse });
  mountTemplatePicker({
    onTemplateChange: (nextTemplateId) => {
      const currentRaw = document.getElementById('request-input').value || getState().raw;
      if (currentRaw && currentRaw.trim() && getState().analysis) {
        handleAnalyse(currentRaw, { templateId: nextTemplateId, keepFocus: true });
      }
    },
  });
  mountHandoff();
  onDraftEdit(state => {
    syncUndoButton();
    renderHandoff(state);
    persistIfEnabled();
    if (['share', 'milestones', 'proof'].includes(state.powerTab)) renderPowerSuite(state);
  });
  mountChecklistForm();
  mountFilterBar();
  mountToneSelect();
  mountCopyButtons(getState);
  mountPowerSuite({
    onPersist: persistIfEnabled,
    onPlaybookChange: (playbook) => {
      const currentRaw = document.getElementById('request-input').value || getState().raw;
      if (currentRaw && currentRaw.trim()) {
        set({ playbook }, { silent: true });
        handleAnalyse(currentRaw, { templateId: getState().templateId, playbook, keepFocus: true });
      } else {
        set({ playbook });
      }
    },
  });
  subscribe(renderAll);

  // F28 — undo
  document.getElementById('btn-undo').addEventListener('click', () => {
    if (undo()) {
      setRaw(getState().raw);
      persistIfEnabled();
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
    try {
      setRaw(draft.raw);
      set({
        raw: draft.raw,
        templateId: draft.analysis.templateId || 'general',
        playbook: draft.analysis.playbook || getState().playbook,
        analysis: draft.analysis,
      });
      showToast('Restored your auto-saved draft (auto-save is ON).');
    } catch {
      setRaw('');
      set({ analysis: null, raw: '', templateId: 'general', playbook: undefined });
      showToast('Saved draft could not be opened. Clear saved data or start a new request.');
    }
  }

  renderAll(getState());
}

boot();
