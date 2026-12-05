/**
 * F31 copy questions · F32 copy full brief · F33 tone-aware output ·
 * F34 visible confirmation · F35 download .md/.txt · F36 print.
 */
import { el } from '../utils/dom.js';
import { copyText } from '../utils/clipboard.js';
import { downloadFile, buildBriefPlainText } from '../utils/download.js';
import { renderQuestionsText } from '../data/tones.js';
import { showToast } from './toast.js';

export function mountCopyButtons(getState) {
  // F31 — copy open questions in the selected tone (F33)
  el('btn-copy-questions').addEventListener('click', async () => {
    const a = getState().analysis;
    if (!a || !a.questions.length) {
      showToast('Nothing to copy yet — analyse a request first.');
      return;
    }
    const openQs = a.questions.filter((q) => !q.answered);
    const listToSend = openQs.length ? openQs : a.questions;
    const text = `Questions for the client:\n\n${renderQuestionsText(listToSend, getState().tone)}`;
    const ok = await copyText(text);
    showToast(ok ? `✓ ${listToSend.length} question${listToSend.length === 1 ? '' : 's'} copied!` : 'Copy failed — select and copy manually.');
  });

  // F32 — copy the full brief as Markdown
  el('btn-copy-brief').addEventListener('click', async () => {
    const a = getState().analysis;
    if (!a) {
      showToast('Analyse a request first.');
      return;
    }
    const ok = await copyText(buildBriefMarkdown(a, getState().tone));
    showToast(ok ? '✓ Brief copied as Markdown!' : 'Copy failed — select and copy manually.');
  });

  // F36 — print / save as PDF (stylesheet in css/print.css)
  el('btn-print').addEventListener('click', () => {
    if (!getState().analysis) {
      showToast('Analyse a request first.');
      return;
    }
    window.print();
  });

  // F35 — client-side downloads
  el('btn-dl-md').addEventListener('click', () => {
    const a = getState().analysis;
    if (!a) return showToast('Analyse a request first.');
    const ok = downloadFile('briefready-brief.md', buildBriefMarkdown(a, getState().tone), 'text/markdown;charset=utf-8');
    showToast(ok ? '⬇ briefready-brief.md downloaded' : 'Download failed.');
  });

  el('btn-dl-txt').addEventListener('click', () => {
    const a = getState().analysis;
    if (!a) return showToast('Analyse a request first.');
    const ok = downloadFile('briefready-brief.txt', buildBriefPlainText(a), 'text/plain;charset=utf-8');
    showToast(ok ? '⬇ briefready-brief.txt downloaded' : 'Download failed.');
  });
}

/** F32 — the full brief as plain Markdown (questions in the chosen tone + answered audit trail). */
export function buildBriefMarkdown(a, tone = 'chat') {
  const out = ['# Draft brief (BriefReady)', ''];
  for (const f of a.brief.fields) {
    out.push(`## ${f.label}`, '');
    out.push(f.value ? f.value : '_To be confirmed_');
    out.push('');
  }
  out.push('## Deliverables checklist', '');
  if (a.checklist.length) {
    a.checklist.forEach((c) => out.push(`- [${c.done ? 'x' : ' '}] ${c.label}`));
  } else {
    out.push('- _none confirmed yet_');
  }
  out.push('');

  const openQs = a.questions.filter((q) => !q.answered);
  const answeredQs = a.questions.filter((q) => q.answered);

  out.push('## Open questions for the client', '');
  out.push('```text');
  out.push(renderQuestionsText(openQs, tone));
  out.push('```');

  if (answeredQs.length) {
    out.push('', '## Answered questions (verified from client replies)', '');
    answeredQs.forEach((q) => {
      out.push(`- [x] **${q.text}** — _“${q.answerQuote || 'Confirmed'}”_`);
    });
  }

  out.push('', '> ' + a.brief.disclaimer, '');
  return out.join('\n');
}
