# BriefReady — Product Architecture & Technical Decisions (Round 2)

Team Solo Sprint · Pandrala Dharma Kovidh · Round 2: The Build

## 1. Overview

BriefReady is a **browser-only static web application**. A user pastes one
client request; a deterministic rule-based engine produces a review
(Confirmed / Unclear / Missing with citations), a draft brief, a deliverables
checklist and a prioritised question list. **No backend, no AI model, no
integrations, no accounts, no network calls** — matching both the problem
statement ("No integrations are required") and the Round 1 plan.

```
┌────────────────────────────────────────────────────────────────────┐
│  index.html + css/*                 UI layer (js/ui/*)            │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────────────────┐    │
│  │ Input /  │  │ Review   │  │ Brief · Checklist · Questions │    │
│  │ Original │◄─┤ Filters  │◄─┤ Editing · Copy · Download     │    │
│  │ (F1-F6)  │  │ (F12-F20)│  │ (F21-F36)                    │    │
│  └────┬─────┘  └────┬─────┘  └──────────────┬────────────────┘    │
│       │             │                       │                     │
│       └─────────────┼───────────────────────┘                     │
│                     ▼                                             │
│              js/state.js — single store + undo (F28) + filter (F20)│
│                     ▼                                             │
│  js/engine/pipeline.js — 6-stage analysis (pure, DOM-free)        │
│  normalize → segment → extract → classify → verify → guardrail    │
│                     ▲                                             │
│              js/data/* — vague-term dictionary, lexicons,         │
│                          core decisions, samples, tones           │
│                                                                    │
│  tests/* — node:test suite (76 tests) · CI on every push          │
└────────────────────────────────────────────────────────────────────┘
         Storage: NONE by default · opt-in localStorage (F37, one module)
```

## 2. The 6-stage pipeline (the technical heart)

| Stage | Module | Role |
|---|---|---|
| 1 Normalise | `engine/normalize.js` | Deliberately performs **no character substitution** — every offset downstream is an offset into the exact pasted text, so quotes are always locatable. |
| 2 Segment | `engine/segment.js` | Splits sentences and clauses, each with exact `[start, end)` offsets. |
| 3 Extract | `engine/extractors/*` | Five lexicon/regex extractors: deliverables, features, constraints/budget, dates (explicit vs relative vs urgency), responsibilities. |
| 4 Classify | `engine/classify.js` | Conservative rules: vague span, conditional wording or forced-vague date → **Unclear**; absent core decision → **Missing**; otherwise Confirmed. Dedupes by label across categories. |
| 5 Verify | `engine/verify.js` | **Every citation must be an exact substring at the claimed offsets.** Any failure downgrades the point and strips the quote — a failed item can never be shown as Confirmed. |
| 6 Guardrail | `engine/guardrail.js` | Final gate: a brief field is only "confirmed" if every source point is a verified Confirmed item. Everything else becomes **To be confirmed**. |

Because verify and guardrail are *separate stages from extraction*, a parser
mistake can make a point Missing/Unclear but **cannot create a false fact** in
the brief. This is architectural, not a prompt instruction — there is no model
to instruct.

## 3. Main technical decisions (and why)

| Decision | Reason |
|---|---|
| **Vanilla HTML/CSS/JS with ES modules, zero dependencies** | Submitted plan states this stack; no build step = no toolchain risk; judges can read every line; licence risk = none. |
| **Rule-based deterministic engine (no AI)** | Round 1 plan + problem statement: assumptions must not be presented as facts. Determinism also makes citations verifiable by code and output repeatable (tested). |
| **No backend / static hosting (Vercel)** | Removes server cost, downtime and privacy exposure; gives judges a live link that cannot fail; fits a solo build window. |
| **Offsets instead of string-matching quotes at render time** | Quotes are slices located in the original; click-to-locate (F14) and inline highlighting (F6) reuse the same offsets — one source of truth for citation, highlight and verification. |
| **Single store (`state.js`) with silent local mutations** | Full re-render only on a new analysis; typing in a brief field or toggling a checkbox never steals focus (accessibility). Undo snapshots the analysis object (structured clone, capped at 10). |
| **Longest-phrase noun matching** | Leftmost regex matching picked `page` inside "5-page website"; `longestPhraseMatch` picks the longest noun so labels read naturally. |
| **Vague adjectives never enter Confirmed labels** | Style words ("modern", "clean") are stripped from labels and handled by the vague-term dictionary as their own flagged items — so a Confirmed value can never contain a dictionary vague term (enforced by test). |
| **User edits tagged, never silent** | "Confirmed by user" / "Edited by you" badges keep client words and user words visually distinct; rebuilds after reclassification never overwrite user-edited fields. |
| **Opt-in storage isolated in one module** | `tests/privacy.test.js` fails the build if any other file touches browser storage or a network API — privacy is enforced by CI, not by promise. |

## 4. Data model (analysis result)

```js
analysis = {
  text,                 // exact pasted text (offsets refer to this)
  points:    [{ id, category, label, status, reason, quote:{start,end,text}, source, origStatus? }],
  vagueFlags:[{ term, canonical, reason, question, priority, start, end, quote }],
  decisions: [{ id, label, question, priority, status, reason, quote }],
  brief:     { fields:[{ id, label, value, status, sourceIds, source, edited }], disclaimer },
  checklist: [{ id, label, done, source }],
  questions: [{ id, text, priority, source }],
  clarity,             // heuristic: confirmed core decisions ÷ 8 (formula shown in UI, F19)
  stats, analysedAt
}
```

## 5. Security & responsible design

- All pasted text is rendered through `escapeHtml()` or `textContent` — XSS-safe plain text (tested by design of `js/utils/dom.js`).
- No `fetch`, XHR, beacons, websockets, external URLs, `eval` or `new Function` anywhere in shipped code — **asserted by `tests/privacy.test.js`**.
- Storage allowed only in `js/utils/storage.js`, off by default, with a Clear-data button (F37).
- Human oversight: output is labelled a draft; every field is editable; reclassification is reversible (F26 + F28 undo, 10 states).
- Accessibility: semantic HTML, skip link, focus-visible outlines, status by text+symbol (never colour alone), polite live regions, reduced-motion support (F39; see `A11Y.md`).

## 6. Testing strategy

- **76 automated tests**, zero dependencies, Node built-in runner (`npm test`), CI on every push (`.github/workflows/ci.yml`).
- **Citations**: 100% of quotes on all 15 fixture requests are exact substrings at claimed offsets (Improvement A).
- **Guardrail**: no vague dictionary term may appear in a confirmed brief value; unclear/missing labels may never leak into the brief; TBC fields must hold `null`.
- **Determinism**: identical input → deep-equal output.
- **Dictionary**: ≥30 unique terms, each with reason + question + priority (Improvement B).
- **Reclassify/undo**: user-confirmed distinct from client-confirmed; edits survive rebuilds; history capped at 10 (Improvement C).
- **Privacy**: source scan for network/storage violations.
- Fixtures: 15 varied requests (vague, detailed, contradictory, very short, very long, conditional…).

## 7. Libraries, templates, external services

| Item | Status |
|---|---|
| Runtime libraries | **None** (zero dependencies) |
| Templates/boilerplate | **None** — all files written for this project |
| AI models / APIs | **None** |
| External services | None at runtime; GitHub (hosting source) + Vercel (static hosting) at deploy time |
| Fonts | System font stack only (no CDN) |
| Data sources | Only the user's pasted text + team-authored static data (dictionary, lexicons, samples, tones) |

## 8. Known limitations (stated honestly in the product)

- English-first rule-based parser; unusual phrasing can be missed (users are
  told to read the original beside the draft — footer note).
- Responsibilities extractor has intentionally limited coverage; anything
  uncertain is labelled Unclear rather than guessed.
- The clarity score is a heuristic (formula displayed in the UI).
