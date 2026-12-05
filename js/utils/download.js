/**
 * F35 — Client-side file download (.txt / .md).
 * Blob + object URL — no server, no network.
 */
export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/** Plain-text rendering of the analysis (for .txt downloads). */
export function buildBriefPlainText(a) {
  const out = ['DRAFT BRIEF — BriefReady', '='.repeat(40), ''];
  for (const f of a.brief.fields) {
    out.push(f.label.toUpperCase(), '-'.repeat(f.label.length));
    out.push(f.value ? f.value : 'To be confirmed');
    out.push('');
  }
  out.push('DELIVERABLES CHECKLIST', '-'.repeat(23));
  if (a.checklist.length) {
    a.checklist.forEach((c) => out.push(`[${c.done ? 'x' : ' '}] ${c.label}`));
  } else {
    out.push('(none confirmed yet)');
  }
  out.push('');

  const openQs = a.questions.filter((q) => !q.answered);
  const answeredQs = a.questions.filter((q) => q.answered);

  out.push('OPEN QUESTIONS FOR THE CLIENT', '-'.repeat(29));
  if (openQs.length) {
    openQs.forEach((q, i) => out.push(`${i + 1}. [${q.priority.toUpperCase()}] ${q.text}`));
  } else {
    out.push('(all questions answered)');
  }
  if (answeredQs.length) {
    out.push('', 'ANSWERED QUESTIONS (CLIENT CITED)', '-'.repeat(33));
    answeredQs.forEach((q, i) => out.push(`${i + 1}. [ANSWERED] ${q.text} -> "${q.answerQuote || 'Confirmed'}"`));
  }

  out.push('');
  out.push(a.brief.disclaimer);
  return out.join('\n');
}
