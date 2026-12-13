# FEATURES.md — Complete Feature & Module Map

Source: `BriefReady_Round1_Plan (1).pdf` (Section 5 & Section 12) + Official Problem Statement.

**13 December 2026** · 151/151 Node tests passed. Live Proof passed 29/29 on [production](https://briefready-kappa.vercel.app/). See the testing guide for browser coverage and remaining gaps.

---

## 1. Tier Summary (Original Round 1 Plan — 40 Features)

| Tier | Features (#) | Count | Status |
|---|---|---|---|
| **Tier 1 — Core MVP** | 1, 2, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 21, 22, 23, 29, 31, 38 | 20 | Mapped; see test coverage and known limits |
| **Tier 2 — Strong Usability** | 3, 4, 5, 14, 19, 20, 24, 25, 26, 27, 30, 32, 34, 35 | 14 | Mapped; see test coverage and known limits |
| **Tier 3 — Polish** | 28, 33, 36, 37, 39, 40 | 6 | Mapped; see test coverage and known limits |
| **Total Core Plan** | | **40** | Mapped below; see current tests and known limits for verified behavior |

---

## 2. The Three Named Improvements (Judged in Rounds 2 & 3)

| ID | Named Improvement | Features | Verification Proof |
|---|---|---|---|
| **A** | **Verified citations with click-to-locate** | 6, 13, 14 | `tests/citations.test.js` + `js/engine/proof.js`: Covered fixture and Round 3 tests verify exact `[start, end)` substring matches for extracted point, vague-flag, conflict, and reply quotes. Click-to-locate is a UI behavior; not every format has been browser-tested in this round. |
| **B** | **Vague-term explanations** | 15, 16 | `tests/vagueTerms.test.js` + `tests/guardrail.test.js`: 66 curated terms (`>= 30` target), each carrying a risk explanation, clarifying question, and priority. |
| **C** | **Human-review controls** | 23, 26, 28 | `tests/reclassify.test.js`: Inline brief edits (`✎ Edited by you`) survive rebuilds; reclassified points carry `✎ Confirmed by user`; Undo (`↩ Undo`) restores the last 10 snapshots. |

---

## 3. S-Tier & Round-3 Differentiator Modules

| # | Module | Purpose | Primary Files | Automated Tests |
|---|---|---|---|---|
| **S1** | **Scope-Creep Detector** | Diffs a follow-up client message against the current brief; flags verified additions, removals, and deadline/budget shifts; removals are reported separately under **Removed** | `js/engine/scopeCreep.js`, `js/ui/powerSuite.js` | `tests/sTierModules.test.js`, `tests/reviewFixes.test.js` |
| **S2** | **Live Proof & Self-Test Runner** | Re-verifies every active quote & guardrail rule live on screen and runs a 29-check engine benchmark suite across 15 fixtures when the Live Proof function is invoked | `js/engine/proof.js`, `js/data/benchmarkFixtures.js`, `js/ui/powerSuite.js` | `tests/sTierModules.test.js` |
| **S3** | **Client Reply Integrator & Thread Tracker** | Merges client replies into the brief: settles open decisions with verified reply quotes, marks questions `✓ Answered`, preserves user edits, climbs Clarity %, and supports Undo | `js/engine/replyIntegrator.js`, `js/state.js`, `js/ui/powerSuite.js` | `tests/sTierModules.test.js` |
| **S4** | **Zero-Server Shareable Brief Link** | Compresses the draft brief into `#brief=z1...` URL fragment (`CompressionStream('deflate-raw')`) for read-only client/team viewing with zero backend | `js/utils/shareHash.js`, `js/ui/powerSuite.js` | `tests/sTierModules.test.js` |
| **R3-1** | **Contradiction & Conflict Radar** | Flags conflicting dates, platform negations, scope-vs-budget clashes, and `"simple ... like Amazon"` with dual clickable quotes; holds back contradicted fields as `To be confirmed` | `js/engine/contradictions.js`, `js/ui/conflictsPanel.js`, `js/engine/guardrail.js` | `tests/contradictionsAndTemplates.test.js` |
| **R3-2** | **Project-Type Brief Templates** | Optional Website / App / Branding / Content rubric lenses that add domain-specific open checks & questions without inventing facts | `js/data/templates.js`, `js/ui/templatePicker.js` | `tests/contradictionsAndTemplates.test.js` |
| **R3-3** | **Multi-Format Thread & File Intake** | Pasted chat/email plus local `.txt`, `.md`, `.eml`; explicit role labels only, unknown-speaker masking, false-heading guards, nested multipart decoding, UTF-8 encoded headers, attachment filtering, exact visible-text offsets | `js/engine/intake.js`, `js/engine/segment.js`, `js/ui/inputPane.js` | `tests/round3.test.js`, `tests/reviewFixes.test.js` |
| **R3-4** | **Milestone, Sign-off & Change-Request Pack** | Discovery/Review/Handover draft phases, per-deliverable checks with clearly related client requirements, verified quotes and exclusions; additions/removals/shifts separated, unsupported terms left TBC | `js/engine/milestones.js`, `js/engine/scopeCreep.js`, `js/ui/powerSuite.js` | `tests/round3.test.js`, `tests/reviewFixes.test.js` |
| **R3-5** | **Hinglish & Local Studio Playbooks** | Expanded Hindi-English code-switch terms and currency formats; Hinglish logo/banner extraction and content-handoff responsibilities; versioned JSON import/export for custom red flags and mandatory questions | `js/data/lexicons.js`, `js/data/vagueTerms.js`, `js/data/playbooks.js` | `tests/round3.test.js`, `tests/reviewFixes.test.js` |

---

## 4. Full 40-Feature → File Map

| # | Feature | Tier | Primary File(s) |
|---|---|---|---|
| 1 | Single-paste request box | 1 | `index.html`, `js/ui/inputPane.js` |
| 2 | Side-by-side original view | 1 | `js/ui/originalView.js`, `css/layout.css` |
| 3 | Sample request presets (incl. official prompt) | 2 | `js/data/samples.js`, `js/ui/inputPane.js` |
| 4 | Word and character counter | 2 | `js/ui/inputPane.js` |
| 5 | Clear and reset (with confirm + undo) | 2 | `js/ui/inputPane.js`, `js/state.js` |
| 6 | Inline phrase highlighting | 1 | `js/ui/originalView.js`, `js/engine/verify.js` |
| 7 | Deliverables extractor | 1 | `js/engine/extractors/deliverables.js` |
| 8 | Feature & functionality parser | 1 | `js/engine/extractors/features.js` |
| 9 | Constraints & budget detector | 1 | `js/engine/extractors/constraints.js` |
| 10 | Dates & deadline extractor | 1 | `js/engine/extractors/dates.js` |
| 11 | Responsibilities extractor | 1 | `js/engine/extractors/responsibilities.js` |
| 12 | Three-status labelling (`Confirmed`/`Unclear`/`Missing`) | 1 | `js/engine/classify.js`, `js/ui/reviewList.js` |
| 13 | Exact-quote citation engine | 1 | `js/engine/verify.js` |
| 14 | Click-to-locate citation (all quotes & replies) | 2 | `js/ui/originalView.js`, `js/ui/reviewList.js`, `js/ui/missingChecklist.js` |
| 15 | Vague-term dictionary flagging (66 terms) | 1 | `js/data/vagueTerms.js`, `js/ui/vagueTerms.js` |
| 16 | Why-it-matters explanations | 1 | `js/data/vagueTerms.js`, `js/ui/vagueTerms.js` |
| 17 | Missing-decision checklist | 1 | `js/data/coreDecisions.js`, `js/ui/missingChecklist.js` |
| 18 | No-assumption guardrail | 1 | `js/engine/guardrail.js` |
| 19 | Brief clarity score (heuristic formula shown) | 2 | `js/engine/pipeline.js`, `js/ui/clarityScore.js` |
| 20 | Filter by status | 2 | `js/ui/reviewList.js` |
| 21 | Auto-generated draft brief | 1 | `js/engine/brief.js`, `js/ui/briefEditor.js` |
| 22 | To-be-confirmed placeholders | 1 | `js/engine/guardrail.js`, `js/ui/briefEditor.js` |
| 23 | Inline brief editing (`✎ Edited by you`) | 1 | `js/ui/briefEditor.js`, `js/state.js` |
| 24 | Deliverables checklist generator | 2 | `js/ui/deliverables.js` |
| 25 | Add / remove checklist items | 2 | `js/ui/deliverables.js`, `js/state.js` |
| 26 | Status reclassification (`✎ Confirmed by you`) | 2 | `js/ui/reviewList.js`, `js/state.js` |
| 27 | Definition-of-done section | 2 | `js/engine/brief.js`, `js/ui/briefEditor.js` |
| 28 | Undo / revert (last 10 states) | 3 | `js/state.js`, `js/main.js` |
| 29 | Prioritised, topic-deduplicated client questions | 1 | `js/engine/questions.js`, `js/ui/questionsPanel.js` |
| 30 | Edit and reorder questions | 2 | `js/ui/questionsPanel.js`, `js/state.js` |
| 31 | One-click copy questions | 1 | `js/utils/clipboard.js`, `js/ui/copyExport.js` |
| 32 | One-click copy full brief (`.md`) | 2 | `js/utils/clipboard.js`, `js/ui/copyExport.js` |
| 33 | Client reply tone selector (Chat / Formal Email) | 3 | `js/data/tones.js`, `js/ui/questionsPanel.js` |
| 34 | Copy confirmation (`Copied!` toast) | 2 | `js/ui/toast.js` |
| 35 | Download brief (`.txt` / `.md`) | 2 | `js/utils/download.js`, `js/ui/copyExport.js` |
| 36 | Print-friendly view (Save as PDF) | 3 | `css/print.css` |
| 37 | Local auto-save (opt-in, off by default) + clear data | 3 | `js/utils/storage.js`, `js/ui/inputPane.js` |
| 38 | Privacy-first local mode (zero network calls) | 1 | `tests/privacy.test.js`, `docs/PRIVACY.md` |
| 39 | Accessible keyboard navigation & WCAG AA contrast | 3 | `js/ui/a11y.js`, `tests/a11y.test.js`, `docs/A11Y.md` |
| 40 | Responsive mobile & desktop layout | 3 | `css/layout.css` |

## Additional Round 3 release work

- Client agenda ranks mandatory and high-priority questions, skips answered and duplicate prompts, and shows conflict counts. Full preview includes all open questions and labelled author edits.
- Contact masking is on by default for this preview. Copy or download the exact preview independently of normal exports.
- Opt-in draft recovery includes edits and checklist progress. Undo restores the matching source and project lens. Repeated replies are rejected. Repeated analysis with unchanged settings retains edits.
- Share links have bounded decompression and oversized exports prompt a text download. Production Chrome checks and remaining gaps are recorded in the testing guide.
