/**
 * Tier S Power Suite UI (`#pane-power`) + Shared Read-Only Brief Banner:
 *   Tab 1 (`proof`) — Live Citation Substring Verifier + 28-Check In-Browser Benchmark Suite
 *   Tab 2 (`scope`) — Scope-Creep & Follow-Up Delta Detector + Polite Scope-Check Reply Copy
 *   Tab 3 (`reply`) — Client Reply Integrator & Multi-Message Thread Tracker
 *   Tab 4 (`share`) — Zero-Server Shareable Brief Link (`#brief=...` URL fragment)
 */
import { el, clear, h, span, btn } from '../utils/dom.js';
import { getState, set, applyClientReply } from '../state.js';
import { verifyAnalysisLive, runLiveSelfTestSuite } from '../engine/proof.js';
import { detectScopeCreep, buildScopeCreepReply } from '../engine/scopeCreep.js';
import { encodeBriefHash, encodeBriefHashSync, decodeBriefHash } from '../utils/shareHash.js';
import { SAMPLE_FOLLOW_UP, SAMPLE_CLIENT_REPLY } from '../data/samples.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from './toast.js';
import { announce } from './a11y.js';

let latestSelfTestReport = null;
let followUpDraft = '';
let replyDraft = '';
let lastReplySummary = null;

export function mountPowerSuite({ onPersist }) {
  const tabsHost = el('power-tabs');
  if (tabsHost) {
    const tabButtons = Array.from(tabsHost.querySelectorAll('.power-tab'));
    tabsHost.addEventListener('click', (e) => {
      const tb = e.target.closest('.power-tab');
      if (!tb) return;
      switchPowerTab(tb.dataset.tab);
    });

    // Keyboard arrow navigation across tabs (F39 accessibility)
    tabsHost.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const idx = tabButtons.indexOf(document.activeElement);
      if (idx < 0) return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const next = tabButtons[(idx + dir + tabButtons.length) % tabButtons.length];
      next.focus();
      switchPowerTab(next.dataset.tab);
    });
  }

  // Header shortcut button → jumps straight to Live Proof & runs self-tests
  const jumpProof = el('btn-jump-proof');
  if (jumpProof) {
    jumpProof.addEventListener('click', () => {
      latestSelfTestReport = runLiveSelfTestSuite();
      switchPowerTab('proof');
      const pane = el('pane-power');
      if (pane) pane.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`🔬 Live Proof: ${latestSelfTestReport.passed}/${latestSelfTestReport.total} self-tests passed in ${latestSelfTestReport.durationMs}ms`);
    });
  }

  // Quick Share button in Draft Brief header
  const quickShare = el('btn-share-quick');
  if (quickShare) {
    quickShare.addEventListener('click', async () => {
      const s = getState();
      if (!s.analysis) {
        showToast('Analyse a request first to generate a shareable brief link.');
        return;
      }
      switchPowerTab('share');
      const hash = await encodeBriefHash(s.analysis);
      const url = buildFullShareUrl(hash);
      const ok = await copyText(url);
      const pane = el('pane-power');
      if (pane) pane.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      showToast(ok ? '🔗 Zero-server share link copied!' : 'Share link generated below.');
    });
  }

  // Check URL hash on boot and on hashchange for shared read-only brief links
  const checkIncomingHash = async () => {
    if (!window.location.hash || !window.location.hash.startsWith('#brief=')) return;
    const shared = await decodeBriefHash(window.location.hash);
    if (shared) {
      set({ sharedBrief: shared });
      showToast('Opened shared read-only draft brief from URL fragment.');
    }
  };
  checkIncomingHash();
  window.addEventListener('hashchange', checkIncomingHash);

  // Store persistence callback for client replies
  mountPowerSuite.onPersist = onPersist;
}

export function switchPowerTab(tabId) {
  set({ powerTab: tabId }, { silent: true });
  syncTabButtons(tabId);
  renderPowerSuite(getState());
}

function syncTabButtons(activeTab) {
  const panel = el('power-panel');
  document.querySelectorAll('.power-tab').forEach((b) => {
    const on = b.dataset.tab === activeTab;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
    if (on && panel) panel.setAttribute('aria-labelledby', b.id);
  });
}

function buildFullShareUrl(hash) {
  const base = window.location.href.split('#')[0];
  return `${base}${hash}`;
}

export function renderPowerSuite(state) {
  renderSharedBanner(state);
  const host = el('power-panel');
  if (!host) return;
  syncTabButtons(state.powerTab || 'proof');
  clear(host);

  const tab = state.powerTab || 'proof';
  if (tab === 'proof') renderProofTab(host, state);
  else if (tab === 'scope') renderScopeTab(host, state);
  else if (tab === 'reply') renderReplyTab(host, state);
  else if (tab === 'share') renderShareTab(host, state);
}

/* ---------------- TAB 1: LIVE PROOF & SELF-TEST ---------------- */

function renderProofTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🔬 Mathematical citation & guardrail proof — verify every quote and run the benchmark suite live in your browser.'));

  const actionRow = h('div', 'copy-row');
  actionRow.style.marginTop = '0.4rem';
  actionRow.style.marginBottom = '0.75rem';
  actionRow.appendChild(btn('▶ Run Full 28-Check Engine Benchmark Suite Live', 'btn btn-primary btn-small', () => {
    latestSelfTestReport = runLiveSelfTestSuite();
    renderPowerSuite(getState());
    showToast(`✓ ${latestSelfTestReport.passed}/${latestSelfTestReport.total} engine & guardrail checks passed (${latestSelfTestReport.durationMs}ms)`);
    announce(`${latestSelfTestReport.passed} of ${latestSelfTestReport.total} self-tests passed.`);
  }));
  host.appendChild(actionRow);

  const grid = h('div', 'proof-grid');

  // Left box: Live verification of active analysis
  const activeBox = h('div', 'proof-box');
  activeBox.appendChild(h('h3', '', 'Active analysis proof'));
  activeBox.firstChild.style.marginTop = '0';

  if (!state.analysis) {
    activeBox.appendChild(h('p', 'pane-hint', 'Analyse any request (or click a Sample chip above) to inspect live character-offset verification for every extracted quote and brief field.'));
  } else {
    const proof = verifyAnalysisLive(state.analysis);
    const badgeCls = proof.ok ? 'badge badge--confirmed' : 'badge badge--missing';
    const summaryLine = h('div', 'card-head');
    summaryLine.appendChild(span(badgeCls, proof.ok ? '✓ 100% VERIFIED' : '✗ CHECK FAILED'));
    summaryLine.appendChild(span('mono-tag', `${proof.passedCitations}/${proof.citationCount} quotes exact · ${proof.guardrailChecks.length}/6 brief fields guarded`));
    activeBox.appendChild(summaryLine);

    const list = h('ul', 'proof-list');
    for (const gc of proof.guardrailChecks) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${gc.ok ? '✓' : '✗'} Brief [${gc.field}]: ${gc.detail}`));
      list.appendChild(li);
    }
    for (const c of proof.citations) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${c.sliceMatches ? '✓' : '✗'} ${c.group}: “${c.quoteText}”`));
      li.appendChild(span('mono-tag', `${c.sourceTag} ${c.offsets}`));
      list.appendChild(li);
    }
    activeBox.appendChild(list);
  }
  grid.appendChild(activeBox);

  // Right box: Self-test benchmark runner
  const suiteBox = h('div', 'proof-box');
  suiteBox.appendChild(h('h3', '', 'In-browser benchmark suite (15 fixtures + S-Tier)'));
  suiteBox.firstChild.style.marginTop = '0';

  if (!latestSelfTestReport) {
    latestSelfTestReport = runLiveSelfTestSuite();
  }
  const rep = latestSelfTestReport;
  const head = h('div', 'card-head');
  head.appendChild(span(
    rep.failed === 0 ? 'badge badge--confirmed' : 'badge badge--missing',
    `${rep.failed === 0 ? '✓' : '✗'} ${rep.passed}/${rep.total} PASS`
  ));
  head.appendChild(span('mono-tag', `Completed in ${rep.durationMs}ms · deterministic · 0 network calls`));
  suiteBox.appendChild(head);

  const suiteList = h('ul', 'proof-list');
  for (const ch of rep.checks) {
    const li = h('li', 'proof-row');
    li.appendChild(span('', `${ch.ok ? '✓' : '✗'} ${ch.name}`));
    li.appendChild(span('mono-tag', ch.detail));
    suiteList.appendChild(li);
  }
  suiteBox.appendChild(suiteList);
  grid.appendChild(suiteBox);

  host.appendChild(grid);
}

/* ---------------- TAB 2: SCOPE-CREEP DETECTOR ---------------- */

function renderScopeTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🛡️ Scope-Creep Detector — paste a client follow-up message to flag every new ask or deadline/budget shift not in your current brief.'));

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'First analyse an initial request in Step 1 (for example “Sample · Detailed website”), then paste a follow-up message here to diff against your brief.'));
    return;
  }

  const label = document.createElement('label');
  label.className = 'sr-only';
  label.setAttribute('for', 'scope-followup-input');
  label.textContent = 'Paste client follow-up message';
  host.appendChild(label);

  const ta = document.createElement('textarea');
  ta.id = 'scope-followup-input';
  ta.rows = 4;
  ta.placeholder = 'Paste a later email or WhatsApp follow-up from your client…';
  ta.value = followUpDraft;
  ta.addEventListener('input', () => { followUpDraft = ta.value; });
  host.appendChild(ta);

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('🛡️ Detect scope changes', 'btn btn-primary btn-small', () => {
    if (!ta.value.trim()) {
      showToast('Paste a follow-up message (or load the sample) first.');
      return;
    }
    const delta = detectScopeCreep(state.analysis, ta.value);
    set({ scopeDelta: delta });
    showToast(`Scope check complete: ${delta.newAsks.length} new asks · ${delta.scopeShifts.length} shifts found.`);
  }));
  actions.appendChild(btn('Load sample follow-up', 'btn btn-small', () => {
    followUpDraft = SAMPLE_FOLLOW_UP;
    ta.value = SAMPLE_FOLLOW_UP;
    const delta = detectScopeCreep(state.analysis, SAMPLE_FOLLOW_UP);
    set({ scopeDelta: delta });
    showToast(`Loaded sample follow-up: ${delta.totalDeltaCount} unagreed changes flagged.`);
  }));
  host.appendChild(actions);

  const delta = state.scopeDelta;
  if (!delta || !delta.ok) return;

  const grid = h('div', 'delta-grid');

  const newBox = h('div', 'proof-box');
  newBox.appendChild(h('h3', '', `🚨 Unagreed additions & shifts (${delta.totalDeltaCount})`));
  newBox.firstChild.style.marginTop = '0';

  if (delta.totalDeltaCount === 0) {
    newBox.appendChild(h('p', 'pane-hint', '✓ Zero scope creep detected — every extracted item matches your current brief.'));
  } else {
    const list = h('div', 'card-list');
    for (const item of delta.newAsks) {
      const c = h('div', 'card card--conflict');
      const ch = h('div', 'card-head');
      ch.appendChild(span('badge badge--conflict', '+ New scope ask'));
      ch.appendChild(span('cat-tag', item.category));
      c.appendChild(ch);
      c.appendChild(h('p', 'card-title', item.label));
      c.appendChild(h('p', 'quote', `“${item.quote.text.trim()}”`));
      list.appendChild(c);
    }
    for (const item of delta.scopeShifts) {
      const c = h('div', 'card card--vague');
      const ch = h('div', 'card-head');
      ch.appendChild(span('badge badge--unclear', '⏱ Constraint / date shift'));
      ch.appendChild(span('cat-tag', item.category));
      c.appendChild(ch);
      c.appendChild(h('p', 'card-title', item.label));
      c.appendChild(h('p', 'quote', `“${item.quote.text.trim()}”`));
      list.appendChild(c);
    }
    newBox.appendChild(list);
  }
  grid.appendChild(newBox);

  const matchBox = h('div', 'proof-box');
  matchBox.appendChild(h('h3', '', `✓ Already in your brief (${delta.alreadyCovered.length}) + Reply draft`));
  matchBox.firstChild.style.marginTop = '0';

  if (delta.alreadyCovered.length) {
    const mList = h('ul', 'proof-list');
    for (const m of delta.alreadyCovered) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `✓ ${m.label}`));
      li.appendChild(span('mono-tag', `“${m.quote.text.trim()}”`));
      mList.appendChild(li);
    }
    matchBox.appendChild(mList);
  } else {
    matchBox.appendChild(h('p', 'pane-hint', 'None of the items in this follow-up were in your original brief.'));
  }

  const replyPreview = document.createElement('textarea');
  replyPreview.rows = 6;
  replyPreview.readOnly = true;
  replyPreview.style.marginTop = '0.65rem';
  replyPreview.setAttribute('aria-label', 'Generated scope-check reply');
  replyPreview.value = buildScopeCreepReply(delta, state.tone || 'chat');
  matchBox.appendChild(replyPreview);

  const copyRow = h('div', 'copy-row');
  copyRow.appendChild(btn('📋 Copy scope-check reply', 'btn btn-primary btn-small', async () => {
    const ok = await copyText(replyPreview.value);
    showToast(ok ? '✓ Scope-check reply copied!' : 'Copy failed — select text manually.');
  }));
  matchBox.appendChild(copyRow);

  grid.appendChild(matchBox);
  host.appendChild(grid);
}

/* ---------------- TAB 3: CLIENT REPLY INTEGRATOR ---------------- */

function renderReplyTab(host, state) {
  host.appendChild(h('p', 'list-lead', '💬 Client Reply Integrator — paste your client’s answers to upgrade Missing/Unclear decisions into verified Confirmed facts and mark questions Answered.'));

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'First analyse a vague client request in Step 1 (for example “Sample · Official prompt”), then paste the client’s reply here to watch the brief and clarity score update.'));
    return;
  }

  const label = document.createElement('label');
  label.className = 'sr-only';
  label.setAttribute('for', 'client-reply-input');
  label.textContent = 'Paste client reply with answers';
  host.appendChild(label);

  const ta = document.createElement('textarea');
  ta.id = 'client-reply-input';
  ta.rows = 4;
  ta.placeholder = 'Paste the client’s answers to your questions…';
  ta.value = replyDraft;
  ta.addEventListener('input', () => { replyDraft = ta.value; });
  host.appendChild(ta);

  const integrateNow = (rawText) => {
    const res = applyClientReply(rawText);
    if (!res.ok) {
      showToast('Paste a non-empty client reply first.');
      return;
    }
    lastReplySummary = res.summary;
    replyDraft = '';
    if (mountPowerSuite.onPersist) mountPowerSuite.onPersist();
    showToast(
      `✓ Integrated ${res.summary.replyLabel}: clarity ${res.summary.clarityBefore}% → ${res.summary.clarityAfter}% (${res.summary.decisionsSettled} decisions settled)`
    );
    announce(`Integrated client reply. Clarity rose from ${res.summary.clarityBefore} percent to ${res.summary.clarityAfter} percent.`);
  };

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('💬 Integrate client reply into brief', 'btn btn-primary btn-small', () => {
    integrateNow(ta.value);
  }));
  actions.appendChild(btn('Load & apply sample client reply', 'btn btn-small', () => {
    integrateNow(SAMPLE_CLIENT_REPLY);
  }));
  host.appendChild(actions);

  if (lastReplySummary) {
    const summaryCard = h('div', 'proof-box');
    summaryCard.style.marginTop = '0.75rem';
    const head = h('div', 'card-head');
    head.appendChild(span('badge badge--confirmed', `✓ ${lastReplySummary.replyLabel} integrated`));
    head.appendChild(span('badge badge--reply', `Clarity: ${lastReplySummary.clarityBefore}% → ${lastReplySummary.clarityAfter}%`));
    summaryCard.appendChild(head);
    summaryCard.appendChild(
      h('p', 'settings-hint', `${lastReplySummary.decisionsSettled} rubric decision(s) upgraded · ${lastReplySummary.questionsAnswered} question(s) marked Answered · ${lastReplySummary.newPointsAdded} verified point(s) added. Press ↩ Undo anytime to revert.`)
    );
    host.appendChild(summaryCard);
  }

  // Thread log
  const thread = state.analysis.thread || [];
  if (thread.length > 0) {
    const threadBox = h('div', 'proof-box');
    threadBox.style.marginTop = '0.75rem';
    threadBox.appendChild(h('h3', '', `Message thread (${thread.length})`));
    threadBox.firstChild.style.marginTop = '0';
    const ul = h('ul', 'proof-list');
    for (const msg of thread) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${msg.label}: ${msg.text.slice(0, 120)}${msg.text.length > 120 ? '…' : ''}`));
      li.appendChild(span('mono-tag', `${msg.text.length} chars`));
      ul.appendChild(li);
    }
    threadBox.appendChild(ul);
    host.appendChild(threadBox);
  }
}

/* ---------------- TAB 4: ZERO-SERVER SHAREABLE BRIEF LINK ---------------- */

function renderShareTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🔗 Zero-Server Shareable Brief Link — compresses your draft brief into the URL #hash fragment. No backend, no account, and browsers never send #hash fragments to BriefReady’s host.'));

  const privacyNote = h('div', 'privacy-warning-note');
  privacyNote.setAttribute('role', 'note');
  privacyNote.appendChild(h('strong', '', '⚠ Client-confidentiality notice: '));
  privacyNote.appendChild(span('', 'Although the #brief=… fragment is never sent to a BriefReady server, the link itself embeds your brief summary and open questions in compressed readable form. Anyone who receives the URL — or any chat, email, or document tool where you paste it — can decode its contents. Do not paste links containing confidential client details into public channels.'));
  host.appendChild(privacyNote);

  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'Analyse a client request first to generate a compressed read-only link you can send to a client or teammate.'));
    return;
  }

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.readOnly = true;
  urlInput.className = 'share-url-box';
  urlInput.setAttribute('aria-label', 'Shareable read-only brief URL');
  const syncFallbackHash = encodeBriefHashSync(state.analysis);
  urlInput.value = buildFullShareUrl(syncFallbackHash);
  host.appendChild(urlInput);

  const sizeInfo = h('p', 'mono-tag', `Compressing payload…`);
  host.appendChild(sizeInfo);

  // Upgrade to deflate-compressed z1 hash asynchronously
  encodeBriefHash(state.analysis).then((compressedHash) => {
    if (!compressedHash) return;
    urlInput.value = buildFullShareUrl(compressedHash);
    sizeInfo.textContent = `Fragment size: ${compressedHash.length} chars (${compressedHash.startsWith('#brief=z1.') ? 'deflate-raw compressed' : 'base64url'}) · 0 bytes sent to server.`;
  });

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('🔗 Copy shareable link', 'btn btn-primary btn-small', async () => {
    const ok = await copyText(urlInput.value);
    showToast(ok ? '✓ Shareable brief link copied!' : 'Select the URL box above and copy.');
  }));
  actions.appendChild(btn('👁 Preview read-only client view', 'btn btn-small', async () => {
    const hash = await encodeBriefHash(state.analysis);
    window.history.replaceState(null, '', hash);
    const decoded = await decodeBriefHash(hash);
    if (decoded) {
      set({ sharedBrief: decoded });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Showing the read-only view your client or teammate will see.');
    }
  }));
  host.appendChild(actions);
}

/* ---------------- READ-ONLY SHARED BRIEF BANNER ---------------- */

function renderSharedBanner(state) {
  const banner = el('shared-brief-banner');
  if (!banner) return;
  clear(banner);

  const sb = state.sharedBrief;
  if (!sb) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  const top = h('div', 'pane-title-row');
  const title = h('h2', '', '📄 Shared Draft Brief (Read-Only View)');
  title.id = 'h-shared-brief';
  top.appendChild(title);

  const right = h('div', 'pane-actions');
  right.appendChild(span('badge badge--confirmed', `${sb.clarity}% clarity`));
  right.appendChild(btn('✕ Close shared view', 'btn btn-small', () => {
    if (window.location.hash.startsWith('#brief=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    set({ sharedBrief: null });
  }));
  top.appendChild(right);
  banner.appendChild(top);

  banner.appendChild(h('p', 'settings-hint', 'Decoded locally in your browser from the URL #hash fragment — no server stored or saw this brief.'));

  const grid = h('div', 'shared-grid');
  const fieldsCol = h('div', 'proof-box');
  fieldsCol.appendChild(h('h3', '', 'Brief sections'));
  fieldsCol.firstChild.style.marginTop = '0';

  for (const f of sb.fields) {
    const row = h('div', 'card');
    row.style.marginBottom = '0.45rem';
    const fh = h('div', 'card-head');
    fh.appendChild(span('brief-label', f.label));
    if (f.status === 'tbc' || !f.value) {
      fh.appendChild(span('badge badge--tbc', 'To be confirmed'));
    } else {
      fh.appendChild(span('badge badge--confirmed', '✓ Confirmed'));
      if (f.edited || f.source === 'user') fh.appendChild(span('badge badge--user', '✎ User edited'));
      if (f.source === 'reply') fh.appendChild(span('badge badge--reply', '💬 Client reply'));
    }
    row.appendChild(fh);
    row.appendChild(h('p', '', f.value || 'To be confirmed'));
    fieldsCol.appendChild(row);
  }
  grid.appendChild(fieldsCol);

  const qaCol = h('div', 'proof-box');
  qaCol.appendChild(h('h3', '', `Deliverables (${sb.checklist.length}) & Questions (${sb.questions.length})`));
  qaCol.firstChild.style.marginTop = '0';

  if (sb.checklist.length) {
    const cl = h('ul', 'proof-list');
    for (const c of sb.checklist) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${c.done ? '☑' : '☐'} ${c.label}`));
      cl.appendChild(li);
    }
    qaCol.appendChild(cl);
  }

  if (sb.questions.length) {
    const ql = h('ul', 'proof-list');
    ql.style.marginTop = '0.6rem';
    for (const q of sb.questions) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${q.answered ? '✓ [Answered]' : `[${q.priority.toUpperCase()}]`} ${q.text}`));
      if (q.answered && q.answerQuote) {
        li.appendChild(span('mono-tag', `“${q.answerQuote}”`));
      }
      ql.appendChild(li);
    }
    qaCol.appendChild(ql);
  }

  grid.appendChild(qaCol);
  banner.appendChild(grid);
}
