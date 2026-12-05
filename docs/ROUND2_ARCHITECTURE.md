# BriefReady — Product Architecture & Technical Decisions

Team Solo Sprint · Pandrala Dharma Kovidh

## 1. Architectural Overview

BriefReady is a **100% browser-local static web application** built with zero runtime dependencies. A user pastes an informal project request; a deterministic 7-stage rule-based engine produces a verified review (`Confirmed` / `Unclear` / `Missing` with exact substring citations), flags vague terms and internal contradictions, generates an editable draft brief + deliverables checklist + prioritised questions, and supports follow-up **Scope-Creep Detection**, **Client Reply Integration**, **Live Mathematical Proof**, and **Zero-Server `#brief=...` URL Sharing**.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  index.html + css/*                       UI Layer (js/ui/*)             │
│  ┌───────────────┐  ┌─────────────────┐  ┌─────────────────────────────┐ │
│  │ 1. Input +    │  │ 2. Review +     │  │ 3. Draft Brief · Checklist  │ │
│  │ Original View │◄─┤ Contradictions  │◄─┤ · Questions · Copy/Export   │ │
│  │ + Templates   │  │ + Vague/Rubric  │  │                             │ │
│  └───────┬───────┘  └────────┬────────┘  └──────────────┬──────────────┘ │
│          └───────────────────┼──────────────────────────┘                │
│                              ▼                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │ 4. Power Suite: Live Proof · Scope-Creep · Reply Integrator · Share │ │
│  └───────────────────────────┬─────────────────────────────────────────┘ │
│                              ▼                                           │
│         js/state.js — Single Store + 10-State Undo + Provenance          │
│                              ▼                                           │
│  js/engine/pipeline.js — Pure Deterministic Pipeline (DOM-free)          │
│  1.normalize → 2.segment → 3.extract → 4.classify → 5.verify             │
│             → 5.5.contradictions → 6.guardrail + questions               │
│                              ▲                                           │
│         js/data/* — 44 Vague Terms, Lexicons, Rubric, 5 Templates        │
│                                                                          │
│  tests/* — 100 Automated Tests (node:test) · Node 20 & 22 GitHub CI      │
└──────────────────────────────────────────────────────────────────────────┘
   Storage: NONE by default · Opt-in localStorage isolated in js/utils/storage.js
   Sharing: Deflate-compressed URL #hash fragment (never transmitted over HTTP)
```

---

## 2. The 7-Stage Honest Pipeline

| Stage | Module | Role & Honesty Guarantee |
|---|---|---|
| **1. Normalise** | `js/engine/normalize.js` | Validates non-empty input while performing **zero character substitution**, preserving exact `[start, end)` indices into the pasted string. |
| **2. Segment** | `js/engine/segment.js` | Splits text into sentences and clauses with exact character offsets. |
| **3. Extract** | `js/engine/extractors/*` | Five deterministic extractors: deliverables (`F7`), features (`F8`), constraints/budget (`F9`), dates vs relative/urgency (`F10`), responsibilities (`F11`). Style adjectives are excluded from confirmed labels so vague words cannot sneak into facts. |
| **4. Classify** | `js/engine/classify.js` | Conservative rules: any candidate overlapping a vague flag, matching conditional phrasing (`if`, `maybe`, `might`), or carrying relative/urgency timing becomes **`Unclear`**. Checks the 8 core decisions + optional project-type template rubric. |
| **5. Verify** | `js/engine/verify.js` | **Hard substring gate (`Improvement A`):** checks `sourceText.slice(start, end) === quote.text`. Any failure strips the quote and downgrades `Confirmed → Unclear`. |
| **5.5. Contradictions** | `js/engine/contradictions.js` | Pairwise conflict detector catching competing deadlines, explicit-date + relative-window clashes, direct platform negations (`WordPress` + `no WordPress`), scope-vs-micro-budget tension, and `"simple ... like Amazon"`, citing **both** verified quotes. |
| **6. Guardrail** | `js/engine/guardrail.js` | **Final honesty gate (`F18`):** builds the brief strictly from verified `Confirmed` items; any unresolved or directly contradicted (`blocksBrief: true`) section is forced to `status: 'tbc', value: null` (**To be confirmed**). |

Because **Verify**, **Contradictions**, and **Guardrail** are separate stages from **Extraction**, an extractor mistake can leave an item `Unclear` or `Missing`, **but can never invent a false fact in the brief**.

---

## 3. Key Technical Decisions & Justifications

| Decision | Why We Chose It |
|---|---|
| **Zero-dependency Vanilla ES Modules** | Eliminates bundler breakage, supply-chain risk, and licence ambiguity; every line in `js/` runs identically in modern browsers and Node's native test runner. |
| **Rule-based deterministic parser (zero runtime AI)** | LLMs hallucinate plausible scope details — violating the core problem statement. Deterministic parsing guarantees `analyse(x) === analyse(x)` and exact character-offset citation verification. |
| **Semantic question topic deduplication** | Early testing on `"Build a modern website quickly."` showed overlapping deadline/design questions from decisions, vague terms, and date points. Topic tagging (`deadline`, `budget`, `design-refs`) ensures the user copies **one sharp question per open topic**. |
| **Multi-message citation provenance (`sourceText`)** | When `replyIntegrator.js` merges client answers, each upgraded point/decision stores `replyIndex` + `sourceText`, allowing `verify.js`, `proof.js`, and `originalView.js` to verify and highlight quotes in the **exact message** where the client wrote them. |
| **URL `#hash` compression (`CompressionStream`)** | Allows small studio teams and freelancers to share read-only briefs (`#brief=z1...`) with **zero backend**; per RFC 3986, URL fragments are never sent to servers in HTTP requests. |
| **CI-enforced privacy & WCAG AA contrast tests** | `tests/privacy.test.js` fails the build if any shipped file touches network APIs, external URLs, or storage outside `storage.js`; `tests/a11y.test.js` verifies WCAG 2.1 AA (`>= 4.5:1`) across all 17 colour pairs. |

---

## 4. APIs, AI Models, Datasets, Libraries, Templates & Services Used

| Category | Runtime (Inside Shipped Product) | Development / Hosting |
|---|---|---|
| **APIs & External Services** | **None** (`0` network calls; enforced by `tests/privacy.test.js`) | GitHub (source repository & Actions CI) · GitHub Pages / Vercel (static file hosting) |
| **AI Models** | **None** (100% deterministic JavaScript rules & regexes) | AI assistants disclosed below under Rule 7 |
| **Runtime Libraries / npm Packages** | **None** (`package.json` has `0` dependencies & `0` devDependencies) | Node.js built-in `node:test` & `node:assert` |
| **Datasets** | **None** external — only team-authored lexicons (`vagueTerms.js`, `lexicons.js`, `coreDecisions.js`, `templates.js`) and 15 fictional test fixtures (`requests.json`) | N/A |
| **Starter Templates / Boilerplate** | **None** — all HTML, CSS, JS, tests, and docs authored specifically for BriefReady | N/A |

### Rule 7 & Submission Integrity Disclosure
In accordance with General Rule 7, Submission Integrity, and Section 13 of our Round 1 Plan:
- **Product runtime:** Uses **no AI model and no external API**.
- **Planning & development assistance:** Google Gemini and Anthropic Claude were used during Round 1 planning/proofreading (disclosed in Round 1), and AI coding/documentation assistance (including Arena.ai Agent Mode) was used during the official build window to accelerate implementation, edge-case testing, and documentation under the direction, code review, verification, and sole ownership of **Pandrala Dharma Kovidh**.
