# BriefReady — Project Brief Review

> **Know what the client actually said.**
> Paste one vague client request → get an honest, editable draft brief that separates **Confirmed · Unclear · Missing**, cites exact verified phrases from the client's message, flags vague terms and contradictions, tracks client replies, catches scope creep, and produces a deliverables checklist + prioritised questions.
> **Zero guessing. Zero server. Zero runtime AI. 100% in your browser.**

- **Live Deployed App:** https://pandraladharmakovid-cyber.github.io/BriefReady/
- **Team:** Solo Sprint (Team Size: 1) — **Pandrala Dharma Kovidh** (Team Leader & Sole Builder)
- **Automated Verification:** **100 / 100 tests passing** (`npm test`, zero dependencies, Node 20 & 22 CI + 25-check Live In-Browser Proof Runner)
- **Master Judge Report:** [docs/SUBMISSION_REPORT.md](docs/SUBMISSION_REPORT.md)

---

## Quick Start (Zero Dependencies)

```bash
npm test     # runs all 100 automated tests using Node's built-in node:test runner
npm start    # serves the static app locally at http://localhost:8080
```

No `npm install`, no API keys, no `.env`, and no build step required (Node.js 18+). You can also open the deployed link directly on any phone or laptop.

---

## Why BriefReady Exists (Problem & Core Guarantee)

Freelancers and small teams routinely receive informal chat or email requests such as *"Build a modern website quickly."* General AI chat tools fill the missing gaps with plausible-sounding inventions, causing unpaid rework and scope disputes when the client expected something else.

**BriefReady's architectural guarantee — structurally incapable of guessing:**
1. **Only stated facts enter the brief:** Every `Confirmed` or `Unclear` item must carry an exact `[start, end)` character-offset slice verified by code (`text.slice(start, end) === quote.text`).
2. **Conservative classification:** Conditional, subjective, or relative wording (`modern`, `simple`, `quickly`, `ASAP`, `next week`, `maybe`) is downgraded to `Unclear` — never `Confirmed`.
3. **Separate Guardrail Gate:** `enforceGuardrail()` independently re-verifies every brief section; anything unverified or directly contradicted defaults to **`To be confirmed`**.
4. **Human Oversight Kept Distinct:** User edits and manual promotions carry visible **`✎ Edited by you`** / **`✎ Confirmed by you`** badges so builder assumptions are never confused with the client's words.

---

## Complete Feature Set Delivered

### 1. All 40 Planned Core Features (Round 1 Plan → 100% Built)
- **Step 1 — Paste & Inspect (`F1–F6`, `F37`, `F38`):** Single-paste box, 6 one-click realistic presets (starting with the exact official prompt `"Build a modern website quickly."`), live word/character counter, side-by-side highlighted original view, undoable workspace reset, opt-in local-only auto-save (off by default) with one-click data wipe.
- **Step 2 — Honest Review (`F7–F20`, `F26`):** Deterministic extractors for deliverables, features, constraints/budget, dates/deadlines, and responsibilities; 3-status badges (`✓ Confirmed`, `? Unclear`, `✗ Missing`); click-to-locate citations; 44-entry vague-term risk dictionary with reasons & questions; 8-decision core rubric; heuristic Brief Clarity meter with visible formula; status filters; manual reclassification (`Confirmed by user`).
- **Step 3 — Editable Draft Brief & Export (`F21–F25`, `F27–F36`, `F39`, `F40`):** Confirmed-only draft brief with `To be confirmed` placeholders and Definition of Done, checkable deliverables checklist with add/remove, semantically deduplicated High/Medium/Low client questions with inline edit/reorder/delete, **Concise Chat** vs **Formal Email** tone templates, 10-state **Undo**, one-click copy, `.md`/`.txt` client-side download, print-to-PDF stylesheet, full keyboard/ARIA accessibility, and WCAG 2.1 AA verified contrast.

### 2. The Three Named Improvements (Verified by Automated Tests & Live Demo)
| # | Named Improvement | Implementation & Proof |
|---|---|---|
| **A** | **Verified citations with click-to-locate** (`F6, F13, F14`) | 100% of cited quotes across points, vague flags, rubric decisions, contradictions, and client replies are verified substrings at exact character offsets and highlight/scroll in the original text on click. |
| **B** | **Vague-term risk explanations** (`F15, F16`) | Curated dictionary of **44 vague terms** (`>= 30` target), each showing a concrete one-line risk explanation and a specific clarifying question. |
| **C** | **Human-review controls & provenance** (`F23, F26, F28`) | Inline editing (`✎ Edited by you`), reversible status reclassification (`✎ Confirmed by you`), and 10-snapshot Undo history (`↩ Undo`). |

### 3. S-Tier & Round-3 Differentiator Modules (Step 4 Power Suite)
| Module | What It Solves | Key Files |
|---|---|---|
| **🔬 Live Proof & Self-Test Runner** | Click **Live Proof & Tests** in the header to mathematically verify every active citation & guardrail rule on screen and run a **25-check benchmark suite** across all 15 test fixtures live in the browser. | `js/engine/proof.js`, `js/ui/powerSuite.js` |
| **🛡️ Scope-Creep Detector** | Paste a follow-up client message → diffs it against your agreed brief, quoting **New Unagreed Asks** and **Timeline/Budget Shifts**, and generates a polite scope-check reply. | `js/engine/scopeCreep.js`, `js/ui/powerSuite.js` |
| **💬 Client Reply Integrator & Thread Tracker** | Paste the client's answers to your questions → settles open decisions with verified reply quotes, marks questions **✓ Answered**, preserves manual user edits, and climbs the Clarity Score. | `js/engine/replyIntegrator.js`, `js/ui/powerSuite.js` |
| **🔗 Zero-Server Shareable Brief Link** | Compresses the brief into a `#brief=z1...` URL fragment (`CompressionStream('deflate-raw')`). Opens a read-only client/team brief view with **zero backend** — URL `#` fragments never leave the browser in HTTP requests. | `js/utils/shareHash.js`, `js/ui/powerSuite.js` |
| **⚠ Contradiction & Conflict Radar** | Catches conflicting deadlines (`15 March` + `next week`), self-contradictory constraints (`WordPress` + `no WordPress`), scope-vs-budget clashes, and `"simple ... like Amazon"` with dual clickable quotes — holding back contradicted sections as `To be confirmed`. | `js/engine/contradictions.js`, `js/ui/conflictsPanel.js` |
| **🧭 Project-Type Brief Templates** | Optional rubric lenses (*General, Website, Web/Mobile App, Branding, Content*) that add domain-specific open checks & questions without ever inventing facts. | `js/data/templates.js`, `js/ui/templatePicker.js` |

---

## Repository Structure

```text
BriefReady/
├── index.html                              # App shell: 3-step core layout + Step 4 Power Suite
├── package.json · vercel.json · LICENSE    # Zero-dependency config (MIT License)
├── README.md · FEATURES.md                 # Overview + full 40-feature & S-Tier file map
├── css/
│   ├── base.css · layout.css               # WCAG AA tokens, two-pane desktop → mobile stack
│   ├── components.css · print.css          # UI cards, conflict dual-quotes, tabs, PDF print view
├── js/
│   ├── main.js · state.js                  # Bootstrap, single store, 10-step undo, reply state
│   ├── engine/
│   │   ├── pipeline.js · normalize.js · segment.js
│   │   ├── extractors/ (deliverables, features, constraints, dates, responsibilities)
│   │   ├── classify.js · verify.js · contradictions.js · guardrail.js
│   │   ├── brief.js · questions.js
│   │   ├── proof.js · scopeCreep.js · replyIntegrator.js
│   ├── data/
│   │   ├── vagueTerms.js · lexicons.js · coreDecisions.js
│   │   ├── templates.js · samples.js · tones.js · benchmarkFixtures.js
│   ├── ui/
│   │   ├── inputPane.js · templatePicker.js · originalView.js · reviewList.js
│   │   ├── conflictsPanel.js · vagueTerms.js · missingChecklist.js · clarityScore.js
│   │   ├── briefEditor.js · deliverables.js · questionsPanel.js · copyExport.js
│   │   ├── powerSuite.js · toast.js · a11y.js
│   └── utils/
│       ├── dom.js · clipboard.js · download.js · storage.js · shareHash.js
├── tests/                                  # 100 automated tests (node --test)
│   ├── citations.test.js · guardrail.test.js · extractors.test.js
│   ├── vagueTerms.test.js · reclassify.test.js · tones.test.js · privacy.test.js
│   ├── contradictionsAndTemplates.test.js · sTierModules.test.js · a11y.test.js
│   └── fixtures/requests.json              # 15 varied client request benchmarks
├── docs/
│   ├── SUBMISSION_REPORT.md                # Concise end-to-end report, rubric map & demo script
│   ├── ROUND2_ARCHITECTURE.md              # Pipeline architecture & technical decisions
│   ├── ROUND3_ROADMAP.md                   # Delivered Round-3 modules & future scope
│   ├── TESTING.md                          # 100-test evidence + real bugs caught & fixed
│   ├── PRIVACY.md                          # Privacy, security & responsible-design documentation
│   └── A11Y.md                             # Accessibility audit & verified WCAG AA contrast table
└── .github/workflows/
    ├── ci.yml                              # Runs npm test on Node 20 & Node 22 on every push/PR
    └── deploy-pages.yml                    # Deploys verified static bundle to GitHub Pages
```

---

## Team Contribution & Rule 7 / Submission Integrity Disclosure

- **Team & Individual Contribution (Rule 14):** Team **Solo Sprint** has **1 member** — **Pandrala Dharma Kovidh** (Team Leader & Sole Builder), responsible for 100% of problem analysis, product design, rule-based parser & guardrail architecture, dictionaries, UI/UX, automated test suite, documentation, deployment, and submissions.
- **Runtime Dependencies, APIs & AI Models:** **None.** BriefReady ships zero npm dependencies, calls zero external APIs, and uses zero AI/LLM models at runtime.
- **Development Tooling & AI Assistance Disclosure (Rule 7):** Developed during the official build window using VS Code, Git/GitHub, GitHub Actions/Pages, Node.js (`node:test`), and AI coding/documentation assistants (including Arena.ai Agent Mode and the planning/proofreading tools disclosed in Round 1). All product decisions, rule-based algorithms, guardrail constraints, and test assertions were directed, reviewed, verified, and owned by Pandrala Dharma Kovidh.
