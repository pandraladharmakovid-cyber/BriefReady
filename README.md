# BriefReady — Project Brief Review

> Paste one vague client request → get a draft brief that separates **Confirmed / Unclear / Missing**,
> quotes the original wording, and produces a deliverables checklist + prioritised client questions.
> **No guessing. No server. No AI. Everything runs in your browser.**

Team: **Solo Sprint** — Pandrala Dharma Kovidh
Rounds: Round 1 = The Plan (submitted) · Round 2 = The Build (current) · Round 3 = The Finish

**STATUS: all 40 planned features implemented (Phase 1 + Phase 2) · 76/76 automated tests passing.**

---

## Quick start

```bash
npm test     # run the automated test suite (zero dependencies, Node built-in test runner)
npm start    # serve locally at http://localhost:8080
```

No `npm install` needed — there are no dependencies. (Requires Node.js 18+.)

---

## What this project contains

- **59 files** covering **all 40 planned features** (Tier 1 + Tier 2 + Tier 3) from the Round 1 plan
- A **deterministic, rule-based analysis pipeline** (6 stages: normalise → segment → extract → classify → verify → guardrail)
- **76 automated tests** proving the core promise: every cited quote is an exact substring of the input, no unverified claim can reach the brief, and no network call exists in shipped code
- Docs for architecture, testing, privacy and accessibility (Round 2 submission requirements)
- The 3 Round-3 modules are planned only — see [docs/ROUND3_ROADMAP.md](docs/ROUND3_ROADMAP.md)

See **[FEATURES.md](FEATURES.md)** for the full 40-feature → file map.

---

## File structure

```
briefready/
├── index.html                     # App shell: two-pane layout (original | review)
├── README.md · FEATURES.md · package.json · LICENSE · .gitignore · vercel.json
│
├── css/
│   ├── base.css                   # Reset, design tokens, typography, focus rings (a11y)
│   ├── layout.css                 # Two-pane desktop → stacked mobile (F40)
│   ├── components.css             # Buttons, badges, cards, checklist, questions, toast
│   └── print.css                  # Print stylesheet (F36)
│
├── js/
│   ├── main.js                    # Bootstrap: wires state → engine → UI
│   ├── state.js                   # Single store + history (undo F28) + opt-in autosave (F37)
│   │
│   ├── ui/                        # One module per screen region
│   │   ├── inputPane.js           # F1 paste box · F3 samples · F4 counter · F5 clear
│   │   ├── originalView.js        # F2 side-by-side · F6 inline highlight · F14 click-to-locate
│   │   ├── reviewList.js          # F12 status labels · F20 filters · F26 reclassify
│   │   ├── vagueTerms.js          # F15 flag vague words · F16 why-it-matters
│   │   ├── missingChecklist.js    # F17 missing-decision checklist
│   │   ├── clarityScore.js        # F19 heuristic clarity score (formula shown)
│   │   ├── briefEditor.js         # F21 draft brief · F22 To-be-confirmed · F23 inline edit · F27 DoD
│   │   ├── deliverables.js        # F24 checklist generator · F25 add/remove
│   │   ├── questionsPanel.js      # F29 prioritised questions · F30 edit/reorder · F33 tone
│   │   ├── copyExport.js          # F31/F32 copy · F35 download .txt/.md
│   │   ├── toast.js               # F34 Copied! confirmation (aria-live)
│   │   └── a11y.js                # F39 focus management, keyboard, ARIA helpers
│   │
│   ├── engine/                    # The analysis pipeline (each stage testable alone)
│   │   ├── pipeline.js            # Orchestrates stages 1–6 end to end
│   │   ├── normalize.js           # Stage 1: clean text, keep character offsets
│   │   ├── segment.js             # Stage 2: sentences/clauses with start–end offsets
│   │   ├── extractors/
│   │   │   ├── deliverables.js    # F7  what must be built
│   │   │   ├── features.js        # F8  stated functional requirements
│   │   │   ├── constraints.js     # F9  budget, platform, restrictions
│   │   │   ├── dates.js           # F10 explicit dates vs vague urgency
│   │   │   └── responsibilities.js# F11 who supplies content/images/hosting
│   │   ├── classify.js            # F12 conservative Confirmed/Unclear/Missing rules
│   │   ├── verify.js              # F13 citation engine: quote must be exact substring
│   │   ├── guardrail.js           # F18 no-assumption rule → To be confirmed
│   │   ├── brief.js               # F21/F27 draft brief + definition of done
│   │   └── questions.js           # F29 High/Medium/Low client questions
│   │
│   ├── data/                      # Static, team-authored data (the only "data sources")
│   │   ├── vagueTerms.js          # F15/F16 dictionary ≥30 terms + reason + question
│   │   ├── lexicons.js            # Keyword lexicons for the extractors
│   │   ├── coreDecisions.js       # F17 fixed rubric: pages, content owner, deadline, DoD…
│   │   ├── samples.js             # F3 sample presets (vague website / app / branding)
│   │   └── tones.js               # F33 concise-chat vs formal-email templates
│   │
│   └── utils/
│       ├── dom.js                 # XSS-safe escaping (paste = plain text always)
│       ├── clipboard.js           # F31/F32 copy helpers
│       ├── download.js            # F35 client-side .txt/.md download
│       └── storage.js             # F37 opt-in localStorage (off by default) + clear data
│
├── tests/                         # npm test → node --test (zero deps)
│   ├── citations.test.js          # 100% of cited quotes are exact substrings
│   ├── extractors.test.js         # extractors on 15+ varied sample requests
│   ├── guardrail.test.js          # no unverified claim ever reaches the brief
│   ├── vagueTerms.test.js         # every vague term has reason + question
│   ├── privacy.test.js            # source scan: no fetch/XHR/third-party calls
│   └── fixtures/requests.json     # 15+ samples: vague, detailed, contradictory, short, long
│
├── docs/
│   ├── ROUND2_ARCHITECTURE.md     # architecture + technical decisions (Round 2 deliverable)
│   ├── ROUND3_ROADMAP.md          # the 3 Round-3 modules (NOT built in Round 2)
│   ├── TESTING.md                 # test plan + feedback evidence log
│   ├── PRIVACY.md                 # privacy/security/responsible-design explanation
│   └── A11Y.md                    # accessibility checklist (keyboard, ARIA, contrast)
│
└── .github/workflows/ci.yml       # runs npm test on every push → reliability evidence
```

---

## Round 2 vs Round 3

| | Scope |
|---|---|
| **Round 2 (now)** | All **40 features** built perfectly, plus the 3 named improvements A/B/C (verified citations + click-to-locate, vague-term explanations, human-review controls) — all inside the 40. |
| **Round 3 (later)** | **3 extra modules** planned in [docs/ROUND3_ROADMAP.md](docs/ROUND3_ROADMAP.md) — contradiction detection, project-type templates, client-thread question tracker. Not built now. |

---

## Core promise (tested, not just claimed)

1. Only details the client **actually stated** can appear in the brief as facts.
2. Every Confirmed/Unclear point carries an **exact quote**, verified by code as a substring of the input.
3. When unsure, the engine chooses **Unclear or Missing — never Confirmed**.
4. Everything unresolved shows as **To be confirmed**.

Privacy: no server, no AI API, no accounts, no analytics. Auto-save is opt-in and off by default.
