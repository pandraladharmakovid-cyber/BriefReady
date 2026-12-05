# FEATURES.md — All 40 Planned Features → File Map

Source: Round 1 plan, Section 5 ("Planned Features, Scope and Named Improvements").

> **STATUS (2026-12-05): all 40 features implemented across Phase 1 (Tier 1 +
> checklist core) and Phase 2 (usability + polish). 76/76 tests passing.**
> The 3 Round-3 modules remain separate (see `docs/ROUND3_ROADMAP.md`).

## Tier summary

| Tier | Features | Count | Status |
|---|---|---|---|
| Tier 1 — Core MVP | 1, 2, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 21, 22, 23, 29, 31, 38 | 20 | Round 2 — build first |
| Tier 2 — Strong usability | 3, 4, 5, 14, 19, 20, 24, 25, 26, 27, 30, 32, 34, 35 | 14 | Round 2 — build next |
| Tier 3 — Polish | 28, 33, 36, 37, 39, 40 | 6 | Round 2 — build last |
| **Total** | | **40** | |

## The three named improvements (judged in Rounds 2 & 3)

| | Improvement | Features | Judged by |
|---|---|---|---|
| **A** | Verified citations with click-to-locate | 6, 13, 14 | 100% of cited quotes are exact substrings; clicking a quote highlights it in the original — demonstrated live |
| **B** | Vague-term explanations | 15, 16 | Dictionary ≥30 terms; every flagged term shows its reason; tested on samples |
| **C** | Human-review controls | 23, 26, 28 | Edit everything; "Confirmed by user" stays distinct from client-confirmed; undo = last 10 states |

## Full feature → file map

| # | Feature | Tier | Primary file(s) |
|---|---|---|---|
| 1 | Single-paste request box | 1 | `index.html`, `js/ui/inputPane.js` |
| 2 | Side-by-side original view | 1 | `js/ui/originalView.js`, `css/layout.css` |
| 3 | Sample request presets | 2 | `js/data/samples.js`, `js/ui/inputPane.js` |
| 4 | Word and character counter | 2 | `js/ui/inputPane.js` |
| 5 | Clear and reset (with confirm) | 2 | `js/ui/inputPane.js`, `js/state.js` |
| 6 | Inline phrase highlighting | 1 | `js/ui/originalView.js`, `js/engine/verify.js` |
| 7 | Deliverables extractor | 1 | `js/engine/extractors/deliverables.js` |
| 8 | Feature & functionality parser | 1 | `js/engine/extractors/features.js` |
| 9 | Constraints & budget detector | 1 | `js/engine/extractors/constraints.js` |
| 10 | Dates & deadline extractor | 1 | `js/engine/extractors/dates.js` |
| 11 | Responsibilities extractor | 1 | `js/engine/extractors/responsibilities.js` |
| 12 | Three-status labelling | 1 | `js/engine/classify.js`, `js/ui/reviewList.js` |
| 13 | Exact-quote citation engine | 1 | `js/engine/verify.js` |
| 14 | Click-to-locate citation | 2 | `js/ui/originalView.js` |
| 15 | Vague-term dictionary flagging | 1 | `js/data/vagueTerms.js`, `js/ui/vagueTerms.js` |
| 16 | Why-it-matters explanations | 1 | `js/data/vagueTerms.js`, `js/ui/vagueTerms.js` |
| 17 | Missing-decision checklist | 1 | `js/data/coreDecisions.js`, `js/ui/missingChecklist.js` |
| 18 | No-assumption guardrail | 1 | `js/engine/guardrail.js` |
| 19 | Brief clarity score (heuristic) | 2 | `js/ui/clarityScore.js` |
| 20 | Filter by status | 2 | `js/ui/reviewList.js` |
| 21 | Auto-generated draft brief | 1 | `js/engine/brief.js`, `js/ui/briefEditor.js` |
| 22 | To-be-confirmed placeholders | 1 | `js/engine/guardrail.js`, `js/ui/briefEditor.js` |
| 23 | Inline brief editing | 1 | `js/ui/briefEditor.js` |
| 24 | Deliverables checklist generator | 2 | `js/ui/deliverables.js` |
| 25 | Add / remove checklist items | 2 | `js/ui/deliverables.js` |
| 26 | Status reclassification ("Confirmed by user") | 2 | `js/ui/reviewList.js`, `js/state.js` |
| 27 | Definition-of-done section | 2 | `js/engine/brief.js`, `js/ui/briefEditor.js` |
| 28 | Undo / revert (last 10 states) | 3 | `js/state.js` |
| 29 | Prioritised client questions (H/M/L) | 1 | `js/engine/questions.js`, `js/ui/questionsPanel.js` |
| 30 | Edit and reorder questions | 2 | `js/ui/questionsPanel.js` |
| 31 | One-click copy questions | 1 | `js/utils/clipboard.js`, `js/ui/copyExport.js` |
| 32 | One-click copy full brief | 2 | `js/utils/clipboard.js`, `js/ui/copyExport.js` |
| 33 | Client reply tone selector | 3 | `js/data/tones.js`, `js/ui/questionsPanel.js` |
| 34 | Copy confirmation ("Copied!") | 2 | `js/ui/toast.js` |
| 35 | Download brief (.txt / .md) | 2 | `js/utils/download.js` |
| 36 | Print-friendly view | 3 | `css/print.css` |
| 37 | Local auto-save (opt-in) + clear data | 3 | `js/utils/storage.js`, `js/state.js` |
| 38 | Privacy-first local mode (no network) | 1 | architecture by design · `tests/privacy.test.js` · `docs/PRIVACY.md` |
| 39 | Accessible keyboard navigation | 3 | `js/ui/a11y.js`, semantic HTML/ARIA · `docs/A11Y.md` |
| 40 | Responsive mobile & desktop | 3 | `css/layout.css` media queries |

## Build order (matches feasibility)

1. **Week/Phase A — skeleton:** F1, F2, F12, F38 (layout + status model)
2. **Phase B — extraction engine:** F7, F8, F9, F10, F11, F13 (hardest part: F7/F8/F11)
3. **Phase C — honesty layer:** F15, F16, F17, F18 (vague dictionary ≥30 terms, guardrail)
4. **Phase D — output:** F21, F22, F23, F24, F25, F27, F29, F31 (brief + checklist + questions)
5. **Phase E — usability:** F3, F4, F5, F6, F14, F19, F20, F26, F30, F32, F34, F35
6. **Phase F — polish:** F28, F33, F36, F37, F39, F40

Scope protection: if time runs short, cut from Phase F → E (Tier 3 → Tier 2). The Tier 1 core (Phase A–D) is never traded away.
