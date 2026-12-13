import { handoff } from '../engine/handoff.js';
import { el } from '../utils/dom.js';
import { downloadFile } from '../utils/download.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from './toast.js';

let current;
export function renderHandoff({ analysis }) {
  const panel = el('handoff');
  panel.hidden = !analysis;
  if (current !== analysis) {
    el('mask').checked = true;
    el('include-fields').checked = false;
    panel.open = false;
    current = analysis;
  }
  if (!analysis) {
    el('preview').value = '';
    return;
  }
  const result = handoff(analysis, {
    mask: el('mask').checked, includeFields: el('include-fields').checked,
  });
  el('preview').value = result.text;
  el('agenda-count').textContent = result.total + ' open · ' + result.mandatory + ' mandatory · ' + result.conflicts + ' conflicts';
  el('agenda-note').textContent = 'Showing ' + result.shown + ' of ' + result.total +
    ' open questions. Mandatory first, then highest priority.';
}

export function mountHandoff() {
  const preview = el('preview');
  el('handoff').addEventListener('change', () => renderHandoff({ analysis: current }));
  el('copy-preview').onclick = async () => {
    const ok = await copyText(preview.value);
    if (!ok) preview.select();
    showToast(ok ? 'Preview copied.' : 'Press Ctrl/Cmd+C to copy the selection.');
  };
  el('download-preview').onclick = () => {
    if (!downloadFile('client-review.txt', preview.value)) showToast('Download failed. Try Copy preview.');
  };
}
