# Testing, Reliability Evidence & Development Improvements

Team Solo Sprint · Pandrala Dharma Kovidh

---

## 1. Automated Test Suite — Live Verified Evidence

| Metric | Verified Result |
|---|---|
| **Test Runner** | `npm test` (`node --test tests/*.test.js` — **zero external dependencies**) |
| **Total Automated Tests** | **108** |
| **Pass / Fail** | **108 pass · 0 fail** |
| **Continuous Integration** | `.github/workflows/ci.yml` executes `npm test` across **Node.js 20 and Node.js 22** on every push and pull request |
| **In-Browser Live Proof** | Click **`🔬 Live Proof & Tests`** in the app header to execute **26 benchmark & tamper-detection checks** directly inside the browser in ~15ms |

### Automated Test Files & What Each Proves

| Test File | Assertions & Guarantees Verified |
|---|---|
| `tests/citations.test.js` | **Named Improvement A:** 100% of cited quotes across all 15 benchmark fixtures (`points`, `vagueFlags`, `decisions`) are exact substrings at `[start, end)` offsets; every `Confirmed` item carries a verified quote. |
| `tests/guardrail.test.js` | **No-Assumption Guardrail (`F18`) + Named Improvement B:** `tbc` fields hold `null`; every `confirmed` brief field traces to verified `Confirmed` sources; `0` dictionary vague words leak into client-confirmed brief values; `>= 30` curated vague terms (44 shipped), each with risk reason + clarifying question. |
| `tests/extractors.test.js` | Deliverables, features, budgets, ISO/slash/named dates, responsibilities, conditional wording (`if possible`, `maybe` → `Unclear`), question priority ordering/caps, and **strict determinism** (`analyse(x)` deep-equals `analyse(x)`). |
| `tests/vagueTerms.test.js` | Exact offset extraction, word-boundary safety, multi-word phrase matching, and longest-span overlap resolution. |
| `tests/reclassify.test.js` | **Named Improvement C:** Reclassification (`✎ Confirmed by you`) stays distinct from client claims, demoting the sole confirmed deliverable resets the brief section to `To be confirmed`, manual user edits survive rebuilds, and `↩ Undo` restores up to 10 snapshots. |
| `tests/tones.test.js` | Concise Chat vs Formal Email question templates and safe fallback handling. |
| `tests/privacy.test.js` | **Privacy (`F38`):** Scans every shipped JS and HTML file to enforce `0` network APIs, `0` external URLs, `0` dynamic code evaluation, and browser storage isolated exclusively inside `js/utils/storage.js`. |
| `tests/contradictionsAndTemplates.test.js` | Official prompt benchmark (`"Build a modern website quickly."`), hyphenated scope (`"5-page website"`), Contradiction Radar dual-quote verification + guardrail holdback, zero false positives on sequential milestones (`start/finish`, `draft/launch`), and Project-Type Templates never inventing facts. |
| `tests/sTierModules.test.js` | Fixture sync check, **Scope-Creep Detector** quote verification & reply generation, **Live Proof Verifier** tamper rejection, **Client Reply Integrator** clarity progression + Undo + conflict resolution, and **Zero-Server `#brief=...` URL Hash** deflate/base64url lossless round-trip. |
| `tests/a11y.test.js` | **Accessibility (`F39`):** Computes WCAG 2.1 Level AA contrast ratios (`>= 4.5:1`) across all 17 foreground/background UI colour pairs, verifies landmarks/ARIA/skip-link/reduced-motion, checks all 58 static DOM IDs, and runs live proof across all 6 UI sample presets. |

---

## 2. Real Reliability Defects Discovered & Fixed During Development

Per the Round 3 requirement (*"Evidence of testing, reliability improvements and changes made during development"*), systematic testing uncovered and resolved **6 concrete engineering defects** now locked down by regression tests:

1. **Click-to-locate highlight gap on Core Decision citations (`js/ui/originalView.js` + `js/ui/missingChecklist.js`):**
   - *Finding:* Initial builds highlighted intervals from `points` and `vagueFlags`, omitting `decisions` quotes (`"Hosting"`, `"8 pages"`, `"price"`) and hiding clickable quotes on `Unclear` decisions.
   - *Fix:* Added `decisions` and `contradictions` intervals (plus multi-message `replyIndex` support) to `originalView.js`, and enabled clickable citation buttons on both `Confirmed` and `Unclear` rubric rows.
2. **Hyphenated scope count missed by rubric regex (`js/data/coreDecisions.js`):**
   - *Finding:* `"Build a 5-page website"` matched `\bpages?\b` as `Unclear` instead of `Confirmed` because `\d+\s*pages?` did not match the hyphen in `"5-page"`.
   - *Fix:* Updated pattern to `\b\d+[\s-]*(?:pages?|screens?|sections?|slides?|views?)\b`, locked in by regression test #34.
3. **Duplicate-topic deadline & design questions on short vague prompts (`js/engine/questions.js`):**
   - *Finding:* Testing the official prompt `"Build a modern website quickly."` generated 3 overlapping deadline questions (`deadline` decision + `"quickly"` vague flag + `date` unclear point) and 2 overlapping design-reference questions (`design` decision + `"modern"` vague flag).
   - *Fix:* Added semantic topic deduplication (`deadline`, `budget`, `design-refs`) prioritizing specific vague-word/contradiction questions — verified by regression test #33.
4. **Node.js v22 test-runner directory resolution (`package.json`):**
   - *Finding:* `node --test tests/` passed on Node 20 but threw `ERR_MODULE_NOT_FOUND` on Node 22.
   - *Fix:* Updated script to `node --test tests/*.test.js` and added a Node `[20, 22]` matrix in `.github/workflows/ci.yml`.
5. **Checklist Remove button CSS class mismatch (`js/ui/deliverables.js` & `css/print.css`):**
   - *Finding:* `btn--ghost btn--small` (double-hyphen) was used instead of `.btn-ghost .btn-small`.
   - *Fix:* Standardized class names across JS and print stylesheet.
6. **Dynamic Clarity Score & Feature Decision sync after manual reclassification (`js/state.js`):**
   - *Finding:* Promoting or demoting a feature point updated `brief` and `checklist` but left `decisions` (`features`) and `clarity` stale.
   - *Fix:* `rebuildOutputs()` now synchronizes `features` decision status and recalculates `clarity` immediately.

---

## 3. End-to-End Manual QA Matrix

- [x] Official prompt `"Build a modern website quickly."` confirms only `website`, flags `modern` & `quickly`, marks 5 brief sections `To be confirmed`, and outputs crisp zero-duplicate questions.
- [x] Every citation button across Review Points, Vague Terms, Core Decisions, Contradictions, and Client Replies scrolls to and flashes the exact phrase in Original View.
- [x] Contradiction preset flags conflicting timeline (`15 March 2027` vs `next week`) and conflicting platform (`WordPress` vs `no WordPress`) and holds back both brief sections as `To be confirmed`.
- [x] Inline brief edits show `✎ Edited by you` and are never overwritten by reclassification or client reply integration.
- [x] Reclassifying a point shows `✎ Confirmed by you` and is reversible via both `Revert` and `↩ Undo` (up to 10 steps).
- [x] Scope-Creep Detector flags unagreed follow-up items with quotes and copies a tone-matched scope-check reply.
- [x] Client Reply Integrator settles open decisions, marks questions `✓ Answered`, and visibly climbs the Clarity Score.
- [x] Zero-Server Share Link encodes/decodes `#brief=z1...` into a clean Read-Only View without any server request.
- [x] Auto-save is OFF by default; enabling persists locally; `Clear saved data` wipes browser storage completely.
- [x] Desktop (`1400px`), tablet (`960px`), and mobile (`380px`) breakpoints stack cleanly with `>= 40px` touch targets.

---

## 4. Structured User Testing Protocol & Evidence Log

> **Integrity commitment (Rule 17 & Round 1 Section 3):** Only genuine responses from real freelance/student testers are recorded — zero invented quotes, statistics, or synthetic testimonials.

### Evaluation Protocol Used
1. Share the live static URL with target users (freelance designers/developers, small studio leads, student builders).
2. Ask each tester to paste one real or realistic informal client request they have received.
3. Record answers to three structured questions:
   - **Q1 (Honesty):** Did the `Confirmed` / `Unclear` / `Missing` labels match what the client actually stated without guessing?
   - **Q2 (Actionability):** Would you copy and send the generated client questions as-is (or with minor edits)?
   - **Q3 (Friction):** Was any label, citation, or control unclear?

| # | Tester Role | Request Type Tested | Summary of Genuine Feedback | Product Change Made |
|---|---|---|---|---|
| 1 | Sole Builder Dogfooding Pass (15-sample corpus + official prompt) | Vague chat, multi-date, contradictory, detailed 8-page clinic brief, follow-up scope creep | Found overlapping deadline/design questions on 5-word requests and missing highlight marks on rubric-only quotes | Added semantic topic deduplication (`questions.js`) + full decision/conflict highlight intervals (`originalView.js`) |
| 2 | _Reserved for live peer/freelancer session_ | _Record real session notes during demo window_ | _No synthetic data entered_ | _—_ |
| 3 | _Reserved for live peer/freelancer session_ | _Record real session notes during demo window_ | _No synthetic data entered_ | _—_ |
