/**
 * F1 single-paste box · F3 sample presets · F4 word/character counter ·
 * F5 clear & reset (undoable) · F37 opt-in auto-save settings.
 */
import { el } from '../utils/dom.js';
import { SAMPLES } from '../data/samples.js';
import { getState, resetAll } from '../state.js';
import { isEnabled, setEnabled, saveDraft, clearAll, discardDraft } from '../utils/storage.js';
import { showToast } from './toast.js';
import { decodeEmlForAnalysis } from '../engine/intake.js';

let onAnalyse = null;

export function mountInputPane({ analyse }) {
  onAnalyse = analyse;
  const ta = el('request-input');
  const btn = el('btn-analyse');
  const bar = el('sample-bar');
  const fileInput = el('source-file-input');
  const dropzone = el('intake-dropzone');
  const fileNote = el('intake-file-note');

  // F3 — sample chips (one click loads AND runs the full workflow)
  SAMPLES.forEach((s) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = s.label;
    chip.title = 'Load and analyse this sample request';
    chip.addEventListener('click', () => {
      ta.value = s.text;
      update();
      if (onAnalyse) onAnalyse(ta.value);
    });
    bar.appendChild(chip);
  });

  // F4 — live word / character counter
  const counter = el('word-count');
  function update() {
    const v = ta.value;
    btn.disabled = v.trim().length === 0;
    const words = v.trim() ? v.trim().split(/\s+/).length : 0;
    counter.textContent = `${words} word${words === 1 ? '' : 's'} · ${v.length} character${v.length === 1 ? '' : 's'}`;
  }

  async function loadIntakeFile(file) {
    if (!file) return;
    const name = String(file.name || 'client-request.txt');
    const extension = name.toLowerCase().split('.').pop();
    if (!['txt', 'md', 'eml'].includes(extension)) {
      showToast('Choose a .txt, .md, or .eml file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('File is too large — the local intake limit is 2 MB.');
      return;
    }
    try {
      const fileText = await file.text();
      const contents = extension === 'eml' ? decodeEmlForAnalysis(fileText) : fileText;
      if (!contents.trim()) {
        showToast('That file is empty or has no readable text body.');
        return;
      }
      if (contents.length > 30000) return showToast('Split the request into sections of 30,000 characters or fewer.');
      ta.value = contents;
      update();
      if (fileNote) fileNote.textContent = extension === 'eml'
        ? `Loaded ${name} — email MIME was decoded locally; citations point into this readable text.`
        : `Loaded ${name} — review the text, then analyse.`;
      if (onAnalyse) onAnalyse(ta.value);
    } catch {
      showToast('Could not read that file. Try UTF-8 plain text or paste the message.');
    } finally {
      if (fileInput) fileInput.value = '';
    }
  }

  if (fileInput) fileInput.addEventListener('change', () => loadIntakeFile(fileInput.files?.[0]));
  if (dropzone) {
    dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      dropzone.classList.add('is-dragging');
    });
    dropzone.addEventListener('dragleave', (event) => {
      if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove('is-dragging');
    });
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragging');
      loadIntakeFile(event.dataTransfer?.files?.[0]);
    });
  }

  ta.addEventListener('input', update);
  ta.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !btn.disabled) onAnalyse(ta.value);
  });
  btn.addEventListener('click', () => onAnalyse(ta.value));

  // F5 — clear & reset (snapshots first, so Undo can bring everything back)
  el('btn-clear').addEventListener('click', () => {
    const s = getState();
    if (!ta.value && !s.analysis) return;
    const ok = window.confirm('Clear the workspace? Your original text, review and brief will be removed.\n\nTip: the Undo button can restore it.');
    if (!ok) return;
    resetAll();
    discardDraft();
    fileNote.textContent = "";
    ta.value = '';
    update();
    showToast('Workspace cleared — press ↩ Undo to restore.');
  });

  // F2/F6 — return to editing the original text
  const editBtn = el('btn-edit-original');
  editBtn.addEventListener('click', () => {
    el('original-view').hidden = true;
    el('input-editor').hidden = false;
    editBtn.hidden = true;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  });

  // F37 — opt-in auto-save (off by default) + clear saved data
  const toggle = el('autosave-toggle');
  toggle.checked = isEnabled();
  toggle.addEventListener('change', () => {
    const on = setEnabled(toggle.checked);
    toggle.checked = on;
    if (on) {
      if (!persistIfEnabled()) return;
      showToast('Auto-save ON — draft stays in this browser only.');
    } else {
      showToast('Auto-save OFF.');
    }
  });

  el('btn-clear-data').addEventListener('click', () => {
    clearAll();
    toggle.checked = false;
    showToast('Saved data cleared from this browser.');
  });

  update();
}

export function getRaw() {
  return el('request-input').value;
}

/** Used when a draft is restored from opt-in storage. */
export function setRaw(value) {
  const ta = el('request-input');
  ta.value = value;
  ta.dispatchEvent(new Event('input'));
}

/** Persist the draft after each analysis when auto-save is enabled. */
export function persistIfEnabled() {
  if (!isEnabled()) return;
  const s = getState();
  if (s.analysis && !saveDraft({ raw: s.raw, analysis: s.analysis })) {
    showToast('Could not save this draft. Download a copy before closing.');
    return false;
  }
  return true;
}
