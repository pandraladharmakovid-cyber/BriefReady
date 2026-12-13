/**
 * Tier S Power Suite UI (`#pane-power`) + Shared Read-Only Brief Banner:
 *   Tab 1 (`proof`) — Live Citation Substring Verifier + 29-Check Engine Benchmark Suite
 *   Tab 2 (`scope`) — Scope-Creep & Follow-Up Delta Detector + Polite Scope-Check Reply Copy
 *   Tab 3 (`reply`) — Client Reply Integrator & Multi-Message Thread Tracker
 *   Tab 4 (`share`) — Zero-Server Shareable Brief Link (`#brief=...` URL fragment)
 *   Tab 5 (`milestones`) — Verified phases, draft acceptance checks, out-of-scope list, change order
 *   Tab 6 (`playbook`) — Local Studio Playbook editor + JSON import/export
 */
import { el, clear, h, span, btn } from '../utils/dom.js';
import { getState, set, applyClientReply } from '../state.js';
import { verifyAnalysisLive, runLiveSelfTestSuite } from '../engine/proof.js';
import { detectScopeCreep, buildScopeCreepReply } from '../engine/scopeCreep.js';
import { buildMilestonePack, renderMilestonePackMarkdown, buildChangeOrderAddendum } from '../engine/milestones.js';
import { encodeBriefHash, encodeBriefHashSync, decodeBriefHash } from '../utils/shareHash.js';
import { validateStudioPlaybook, createStudioPlaybookJson, EMPTY_STUDIO_PLAYBOOK } from '../data/playbooks.js';
import { downloadFile } from '../utils/download.js';
import { SAMPLE_FOLLOW_UP, SAMPLE_CLIENT_REPLY } from '../data/samples.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from './toast.js';
import { announce } from './a11y.js';

let latestSelfTestReport = null;
let followUpDraft = '';
let replyDraft = '';
let lastReplySummary = null;
let changeOrderDraft = '';
let changeOrderBaseText = '';
let changeOrderFollowUp = '';

export function mountPowerSuite({ onPersist, onPlaybookChange }) {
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
      if (!hash) return showToast('Brief too large to share. Download the full text instead.');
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
    const hash = window.location.hash;
    const shared = await decodeBriefHash(hash);
    if (hash !== window.location.hash) return;
    if (!shared) {
      set({ sharedBrief: null });
      showToast('Invalid or oversized share link. Ask for the text export.');
    }
    if (shared) {
      set({ sharedBrief: shared });
      showToast('Opened shared read-only draft brief from URL fragment.');
    }
  };
  checkIncomingHash();
  window.addEventListener('hashchange', checkIncomingHash);

  // Store callbacks for the reply and local Studio Playbook panels
  mountPowerSuite.onPersist = onPersist;
  mountPowerSuite.onPlaybookChange = onPlaybookChange;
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

let activeAnalysis;
export function renderPowerSuite(state) {
  if (activeAnalysis !== state.analysis) {
    activeAnalysis = state.analysis;
    followUpDraft = replyDraft = changeOrderDraft = '';
    lastReplySummary = null;
  }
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
  else if (tab === 'milestones') renderMilestonesTab(host, state);
  else if (tab === 'playbook') renderPlaybookTab(host, state);
}

/* ---------------- TAB 1: LIVE PROOF & SELF-TEST ---------------- */

function renderProofTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🔬 Mathematical citation & guardrail proof — verify every quote and run the benchmark suite live in your browser.'));

  const actionRow = h('div', 'copy-row');
  actionRow.style.marginTop = '0.4rem';
  actionRow.style.marginBottom = '0.75rem';
  actionRow.appendChild(btn('▶ Run Full 29-Check Engine Benchmark Suite Live', 'btn btn-primary btn-small', () => {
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
  ta.addEventListener('input', () => {
    followUpDraft = ta.value;
    if (getState().scopeDelta) {
      changeOrderDraft = '';
      set({ scopeDelta: null }, { silent: true });
      host.querySelector('.delta-grid')?.remove();
    }
  });
  host.appendChild(ta);

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('🛡️ Detect scope changes', 'btn btn-primary btn-small', () => {
    if (!ta.value.trim()) {
      showToast('Paste a follow-up message (or load the sample) first.');
      return;
    }
    if (ta.value.length > 30000) return showToast('Split this follow-up into shorter messages (30,000 character limit).');
    const delta = detectScopeCreep(state.analysis, ta.value);
    set({ scopeDelta: delta });
    showToast(`Scope check complete: ${delta.newAsks.length} new asks · ${(delta.removedItems || []).length} removed · ${delta.scopeShifts.length} shifts found.`);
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
  const removedItems = delta.removedItems || [];

  const grid = h('div', 'delta-grid');

  const newBox = h('div', 'proof-box');
  newBox.appendChild(h('h3', '', `🚨 Unagreed scope changes (${delta.totalDeltaCount})`));
  newBox.firstChild.style.marginTop = '0';

  if (delta.optionalItems?.length) {
    newBox.appendChild(h('h4', '', 'Optional items to confirm'));
    for (const p of delta.optionalItems) newBox.appendChild(h('p', 'quote', p.quote.text));
  }
  if (delta.totalDeltaCount === 0) {
    newBox.appendChild(h('p', 'pane-hint', 'No definite changes detected. Check the original message before agreeing.'));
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
    if (removedItems.length) {
      list.appendChild(h('h4', '', 'Removed'));
      for (const item of removedItems) {
        const quote = item.changeQuote || item.quote;
        const c = h('div', 'card card--vague');
        const ch = h('div', 'card-head');
        ch.appendChild(span('badge badge--unclear', '− Removed from agreed scope'));
        c.appendChild(ch);
        c.appendChild(h('p', 'card-title', item.label));
        c.appendChild(h('p', 'quote', `“${quote.text.trim()}”`));
        list.appendChild(c);
      }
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
    matchBox.appendChild(h('p', 'pane-hint', delta.totalDeltaCount > 0
      ? 'No unchanged items from this follow-up were already in your brief.'
      : 'None of the items in this follow-up were in your original brief.'));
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
  if (delta.totalDeltaCount > 0) {
    copyRow.appendChild(btn('🧾 Create change-request addendum', 'btn btn-small', async () => {
      const addendum = buildChangeOrderAddendum(state.analysis, delta);
      if (!addendum.ok) {
        showToast('No verified scope changes are available for an addendum.');
        return;
      }
      changeOrderDraft = addendum.text;
      changeOrderBaseText = state.analysis.text;
      changeOrderFollowUp = delta.followUpText;
      switchPowerTab('milestones');
      const copied = await copyText(changeOrderDraft);
      showToast(copied
        ? 'Change-request addendum generated and copied. Review the draft before sending.'
        : 'Change-request addendum generated below — select and copy it manually.');
    }));
  }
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
    if (rawText.length > 30000) return showToast('Split this reply into shorter messages (30,000 character limit).');
    const res = applyClientReply(rawText);
    if (!res.ok) {
      showToast(res.error === 'duplicate-reply' ? 'This reply is already in the thread.' : 'Paste a non-empty client reply first.');
      return;
    }
    lastReplySummary = res.summary;
    renderPowerSuite(getState());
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
  urlInput.value = syncFallbackHash ? buildFullShareUrl(syncFallbackHash) : '';
  host.appendChild(urlInput);

  const sizeInfo = h('p', 'mono-tag', `Compressing payload…`);
  host.appendChild(sizeInfo);

  // Upgrade to deflate-compressed z1 hash asynchronously
  encodeBriefHash(state.analysis).then((compressedHash) => {
    if (!compressedHash) {
      sizeInfo.textContent = 'This draft exceeds link limits. Download the full brief instead.';
      actions.hidden = true;
      urlInput.hidden = true;
      return;
    }
    urlInput.value = buildFullShareUrl(compressedHash);
    sizeInfo.textContent = `Fragment size: ${compressedHash.length} chars (${compressedHash.startsWith('#brief=z1.') ? 'deflate-raw compressed' : 'base64url'}) · 0 bytes sent to server.`;
  });

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('🔗 Copy shareable link', 'btn btn-primary btn-small', async () => {
    if (!urlInput.value) return showToast('Wait for link generation.');
    const ok = await copyText(urlInput.value);
    showToast(ok ? '✓ Shareable brief link copied!' : 'Select the URL box above and copy.');
  }));
  actions.appendChild(btn('👁 Preview read-only client view', 'btn btn-small', async () => {
    const hash = await encodeBriefHash(state.analysis);
    if (!hash) return showToast('Use the full text download for this draft.');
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

  banner.appendChild(h('p', 'settings-hint', 'This snapshot was supplied by the link creator. Anyone can change a link. Confirm important details with the sender.'));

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

/* ---------------- TAB 5: MILESTONES, SIGN-OFF & CHANGE ORDERS ---------------- */

function renderMilestonesTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🧭 Milestone and sign-off pack — Discovery, Review, and Handover phases built from exact client/reply citations. Phase dates stay To be confirmed; client-stated project dates are listed separately without guessing a phase assignment.'));
  if (!state.analysis) {
    host.appendChild(h('p', 'pane-hint', 'Analyse a request first. This pack uses only verified client/reply facts; user-promoted assumptions are kept out of client-confirmed scope.'));
    return;
  }

  const pack = buildMilestonePack(state.analysis);
  const disclaimer = h('div', 'milestone-disclaimer');
  disclaimer.setAttribute('role', 'note');
  disclaimer.textContent = pack.disclaimer;
  host.appendChild(disclaimer);

  const actions = h('div', 'copy-row');
  actions.appendChild(btn('📋 Copy sign-off pack', 'btn btn-primary btn-small', async () => {
    const ok = await copyText(renderMilestonePackMarkdown(pack));
    showToast(ok ? 'Draft sign-off pack copied.' : 'Copy failed — select the generated text below.');
  }));
  actions.appendChild(btn('⬇ Download sign-off pack (.md)', 'btn btn-small', () => {
    const ok = downloadFile('briefready-milestone-signoff-draft.md', renderMilestonePackMarkdown(pack), 'text/markdown;charset=utf-8');
    showToast(ok ? 'Draft sign-off pack downloaded.' : 'Could not download the pack.');
  }));
  host.appendChild(actions);

  const milestones = h('div', 'milestone-grid');
  for (const milestone of pack.milestones) {
    const card = h('section', 'proof-box milestone-card');
    card.appendChild(h('h3', '', milestone.name));
    card.appendChild(h('p', 'milestone-date', `Date / target: ${milestone.date}`));
    card.appendChild(h('p', '', milestone.purpose));
    card.appendChild(h('p', 'milestone-acceptance', `Phase acceptance: ${milestone.acceptance}`));

    if (milestone.deliverables.length) {
      const itemList = h('div', 'milestone-deliverables');
      for (const { deliverable, acceptance } of milestone.deliverables) {
        const item = h('article', 'milestone-item');
        item.appendChild(h('strong', '', deliverable.label));
        item.appendChild(h('p', 'quote', `Client wording (${deliverable.sourceLabel}): “${deliverable.quote.text}”`));
        item.appendChild(h('p', '', acceptance.text));
        item.appendChild(h('p', 'settings-hint', acceptance.clientApprovalThreshold));
        itemList.appendChild(item);
      }
      card.appendChild(itemList);
    } else if (milestone.id === 'review') {
      card.appendChild(h('p', 'pane-hint', 'No verified client-confirmed deliverables yet — To be confirmed.'));
    }
    milestones.appendChild(card);
  }
  host.appendChild(milestones);

  appendPackItems(host, 'Verified constraints & budget', pack.constraints, 'No verified constraint is available; To be confirmed.');
  appendPackItems(host, 'Client-stated deadlines', pack.deadlines, 'No verified calendar deadline is available; phase dates remain To be confirmed.');
  appendPackItems(host, 'Verified responsibilities', pack.responsibilities, 'No verified responsibility owner is available; To be confirmed.');

  const outBox = h('section', 'proof-box milestone-list-box');
  outBox.appendChild(h('h3', '', 'Explicit out-of-scope list'));
  if (pack.outOfScope.length) {
    const list = h('ul', 'proof-list');
    for (const quote of pack.outOfScope) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `Client wording: “${quote.text}”`));
      list.appendChild(li);
    }
    outBox.appendChild(list);
  } else {
    outBox.appendChild(h('p', 'pane-hint', 'No explicit client exclusion was detected. Confirm exclusions with the client; missing items are not silently treated as out of scope.'));
  }
  host.appendChild(outBox);

  const openBox = h('section', 'proof-box milestone-list-box');
  openBox.appendChild(h('h3', '', 'Open decisions — To be confirmed'));
  const open = pack.openItems.filter((item) => item.status !== 'confirmed');
  if (open.length) {
    const list = h('ul', 'proof-list');
    for (const item of open) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${item.label}: ${item.question}`));
      if (item.quote) li.appendChild(span('mono-tag', `“${item.quote.text}”`));
      list.appendChild(li);
    }
    openBox.appendChild(list);
  } else {
    openBox.appendChild(h('p', 'pane-hint', 'No open rubric decisions were detected. Review the source before approval.'));
  }
  host.appendChild(openBox);

  if (changeOrderDraft && (!state.scopeDelta
    || state.scopeDelta.totalDeltaCount === 0
    || state.analysis.text !== changeOrderBaseText
    || state.scopeDelta.followUpText !== changeOrderFollowUp)) {
    changeOrderDraft = '';
    changeOrderBaseText = '';
    changeOrderFollowUp = '';
  }
  const changeBox = h('section', 'proof-box milestone-list-box');
  changeBox.appendChild(h('h3', '', 'Change-request addendum'));
  changeBox.appendChild(h('p', 'settings-hint', 'When Scope-Creep Detection finds a verified new ask or shift, its one-click addendum appears here. It remains a draft for human review; no cost or date is inferred.'));
  const addendumText = document.createElement('textarea');
  addendumText.className = 'change-order-text';
  addendumText.rows = 14;
  addendumText.readOnly = true;
  addendumText.setAttribute('aria-label', 'Generated draft change-request addendum');
  addendumText.value = changeOrderDraft || 'No change request generated yet. Open the Scope-Creep Detector, paste a follow-up, and run detection first.';
  changeBox.appendChild(addendumText);
  if (changeOrderDraft) {
    const changeActions = h('div', 'copy-row');
    changeActions.appendChild(btn('📋 Copy addendum', 'btn btn-primary btn-small', async () => {
      const ok = await copyText(changeOrderDraft);
      showToast(ok ? 'Draft change-request addendum copied.' : 'Copy failed — select the text above.');
    }));
    changeActions.appendChild(btn('⬇ Download addendum (.md)', 'btn btn-small', () => {
      const ok = downloadFile('briefready-change-request-draft.md', changeOrderDraft, 'text/markdown;charset=utf-8');
      showToast(ok ? 'Draft change-request addendum downloaded.' : 'Could not download the addendum.');
    }));
    changeBox.appendChild(changeActions);
  }
  host.appendChild(changeBox);
}

function appendPackItems(host, title, items, emptyText) {
  const box = h('section', 'proof-box milestone-list-box');
  box.appendChild(h('h3', '', title));
  if (!items.length) {
    box.appendChild(h('p', 'pane-hint', emptyText));
  } else {
    const list = h('ul', 'proof-list');
    for (const item of items) {
      const li = h('li', 'proof-row');
      li.appendChild(span('', `${item.label} — ${item.sourceLabel}`));
      li.appendChild(span('mono-tag', `“${item.quote.text}”`));
      list.appendChild(li);
    }
    box.appendChild(list);
  }
  host.appendChild(box);
}

/* ---------------- TAB 6: STUDIO PLAYBOOK ---------------- */

function renderPlaybookTab(host, state) {
  host.appendChild(h('p', 'list-lead', '🧩 Studio Playbook — add local red-flag phrases and mandatory intake questions, then export or import them as a versioned .json file. Custom flags are citation-verified and can downgrade a related candidate to Unclear; they never confirm facts.'));
  host.appendChild(h('p', 'milestone-disclaimer', 'Private by design: the Playbook stays in this page session unless you explicitly turn on the existing opt-in auto-save. Import/export is a local file operation; nothing is uploaded.'));

  const playbook = state.playbook || { ...EMPTY_STUDIO_PLAYBOOK, redFlagWords: [], mandatoryQuestions: [] };
  const actions = h('div', 'copy-row');
  const importInput = document.createElement('input');
  importInput.type = 'file';
  importInput.accept = '.json,application/json';
  importInput.hidden = true;
  importInput.setAttribute('aria-label', 'Choose a Studio Playbook JSON file to import');
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > 256 * 1024) throw new Error('Playbook JSON must be 256 KB or smaller.');
      const parsed = JSON.parse(await file.text());
      const result = validateStudioPlaybook(parsed);
      if (!result.ok) throw new Error(result.errors[0] || 'Invalid Studio Playbook.');
      applyStudioPlaybook(result.playbook);
      showToast(`Imported “${result.playbook.name}” — ${result.playbook.redFlagWords.length} red flags and ${result.playbook.mandatoryQuestions.length} mandatory questions.`);
    } catch (error) {
      showToast(error instanceof SyntaxError ? 'That file is not valid JSON.' : (error.message || 'Could not import the Playbook.'));
    } finally {
      importInput.value = '';
    }
  });
  actions.appendChild(btn('📥 Import .json', 'btn btn-small', () => importInput.click()));
  actions.appendChild(btn('⬇ Export .json', 'btn btn-small', () => {
    try {
      const json = createStudioPlaybookJson(playbook);
      const filename = `${playbook.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'studio-playbook'}.json`;
      const ok = downloadFile(filename, json, 'application/json;charset=utf-8');
      showToast(ok ? 'Studio Playbook exported as a local JSON file.' : 'Could not export the Playbook.');
    } catch (error) {
      showToast(error.message || 'Could not export the Playbook.');
    }
  }));
  actions.appendChild(btn('↺ Reset Playbook', 'btn btn-small', () => {
    applyStudioPlaybook({ ...EMPTY_STUDIO_PLAYBOOK, redFlagWords: [], mandatoryQuestions: [] });
    showToast('Studio Playbook reset.');
  }));
  actions.appendChild(importInput);
  host.appendChild(actions);

  const metaForm = h('form', 'playbook-form');
  metaForm.appendChild(h('h3', '', 'Playbook name'));
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 80;
  nameInput.value = playbook.name || 'My Studio Playbook';
  nameInput.setAttribute('aria-label', 'Studio Playbook name');
  metaForm.appendChild(nameInput);
  metaForm.appendChild(btn('Save name', 'btn btn-small', () => {
    const result = validateStudioPlaybook({ ...playbook, name: nameInput.value });
    if (!result.ok) return showToast(result.errors[0]);
    applyStudioPlaybook(result.playbook);
  }));
  metaForm.addEventListener('submit', (event) => event.preventDefault());
  host.appendChild(metaForm);

  const flagBox = h('section', 'proof-box playbook-box');
  flagBox.appendChild(h('h3', '', `Red-flag words (${playbook.redFlagWords.length}/50)`));
  const flagForm = h('form', 'playbook-form');
  flagForm.appendChild(h('p', 'settings-hint', 'A matching phrase is shown with your reason and question. Use literal text, not a regular expression.'));
  const term = createPlaybookInput('Red-flag phrase', 'e.g. rush fee later', 'Phrase to flag');
  const reason = createPlaybookInput('Why it is risky', 'Why should the studio review this wording?', 'Risk explanation');
  const question = createPlaybookInput('Clarifying question', 'What should the client confirm?', 'Question for the client');
  const priority = createPrioritySelect('Red-flag priority');
  flagForm.append(term.label, reason.label, question.label, priority.label);
  const addFlag = document.createElement('button');
  addFlag.type = 'submit';
  addFlag.className = 'btn btn-primary btn-small';
  addFlag.textContent = 'Add red flag';
  addFlag.disabled = playbook.redFlagWords.length >= 50;
  flagForm.appendChild(addFlag);
  flagForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const candidate = {
      ...playbook,
      redFlagWords: [...playbook.redFlagWords, {
        term: term.input.value,
        reason: reason.input.value,
        question: question.input.value,
        priority: priority.select.value,
      }],
    };
    const result = validateStudioPlaybook(candidate);
    if (!result.ok) return showToast(result.errors[0]);
    applyStudioPlaybook(result.playbook);
  });
  flagBox.appendChild(flagForm);

  if (playbook.redFlagWords.length) {
    const list = h('div', 'playbook-list');
    playbook.redFlagWords.forEach((entry, index) => {
      const row = h('article', 'playbook-entry');
      const head = h('div', 'card-head');
      head.appendChild(h('strong', '', entry.term));
      head.appendChild(span(`badge badge--prio-${entry.priority}`, entry.priority.toUpperCase()));
      head.appendChild(btn('Remove', 'btn btn-small btn-icon', () => {
        const result = validateStudioPlaybook({
          ...playbook,
          redFlagWords: playbook.redFlagWords.filter((_, i) => i !== index),
        });
        if (result.ok) applyStudioPlaybook(result.playbook);
      }));
      row.appendChild(head);
      row.appendChild(h('p', '', entry.reason));
      row.appendChild(h('p', 'settings-hint', `Ask: ${entry.question}`));
      list.appendChild(row);
    });
    flagBox.appendChild(list);
  } else {
    flagBox.appendChild(h('p', 'pane-hint', 'No custom red flags yet. Built-in English and Hinglish terms still run as usual.'));
  }
  host.appendChild(flagBox);

  const questionBox = h('section', 'proof-box playbook-box');
  questionBox.appendChild(h('h3', '', `Mandatory intake questions (${playbook.mandatoryQuestions.length}/10)`));
  const questionForm = h('form', 'playbook-form');
  const mandatory = createPlaybookInput('Mandatory question', 'e.g. Who gives final approval?', 'Mandatory intake question');
  const mandatoryPriority = createPrioritySelect('Question priority');
  questionForm.append(mandatory.label, mandatoryPriority.label);
  const addQuestion = document.createElement('button');
  addQuestion.type = 'submit';
  addQuestion.className = 'btn btn-primary btn-small';
  addQuestion.textContent = 'Add mandatory question';
  addQuestion.disabled = playbook.mandatoryQuestions.length >= 10;
  questionForm.appendChild(addQuestion);
  questionForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const candidate = {
      ...playbook,
      mandatoryQuestions: [...playbook.mandatoryQuestions, {
        question: mandatory.input.value,
        priority: mandatoryPriority.select.value,
      }],
    };
    const result = validateStudioPlaybook(candidate);
    if (!result.ok) return showToast(result.errors[0]);
    applyStudioPlaybook(result.playbook);
  });
  questionBox.appendChild(questionForm);

  if (playbook.mandatoryQuestions.length) {
    const list = h('ol', 'playbook-question-list');
    playbook.mandatoryQuestions.forEach((item, index) => {
      const li = h('li', 'playbook-entry');
      li.appendChild(span(`badge badge--prio-${item.priority}`, item.priority.toUpperCase()));
      li.appendChild(span('', item.question));
      li.appendChild(btn('Remove', 'btn btn-small btn-icon', () => {
        const result = validateStudioPlaybook({
          ...playbook,
          mandatoryQuestions: playbook.mandatoryQuestions.filter((_, i) => i !== index),
        });
        if (result.ok) applyStudioPlaybook(result.playbook);
      }));
      list.appendChild(li);
    });
    questionBox.appendChild(list);
  } else {
    questionBox.appendChild(h('p', 'pane-hint', 'No Studio questions are required yet.'));
  }
  host.appendChild(questionBox);

  const applied = state.analysis?.playbook;
  const appliedLabel = applied
    ? `Active for current analysis: ${applied.redFlagWords.length} custom red flag(s) and ${applied.mandatoryQuestions.length} mandatory question(s).`
    : 'Your Playbook will be applied the next time you analyse a request.';
  host.appendChild(h('p', 'milestone-disclaimer', appliedLabel));
}

function createPlaybookInput(labelText, placeholder, ariaLabel) {
  const label = document.createElement('label');
  label.className = 'playbook-field';
  label.appendChild(h('span', '', labelText));
  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 240;
  input.placeholder = placeholder;
  input.setAttribute('aria-label', ariaLabel);
  label.appendChild(input);
  return { label, input };
}

function createPrioritySelect(labelText) {
  const label = document.createElement('label');
  label.className = 'playbook-field playbook-priority';
  label.appendChild(h('span', '', labelText));
  const select = document.createElement('select');
  select.setAttribute('aria-label', labelText);
  for (const value of ['high', 'medium', 'low']) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value[0].toUpperCase() + value.slice(1);
    select.appendChild(option);
  }
  label.appendChild(select);
  return { label, select };
}

function applyStudioPlaybook(playbook) {
  if (mountPowerSuite.onPlaybookChange) mountPowerSuite.onPlaybookChange(playbook);
  else set({ playbook });
}
