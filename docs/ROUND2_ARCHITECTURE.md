# BriefReady — Product Architecture & Technical Decisions

Updated 2026-12-13. The original 7-stage analysis pipeline remains in place; Round 3 adds local intake decoding, role-aware segmentation, Studio Playbooks, and a milestone/change-request artifact layer.

## 1. Architecture overview

BriefReady is a static, browser-local application with no runtime package or model dependency. Its rule-based pipeline extracts candidate facts, verifies quote offsets, checks supported contradictions, and builds a draft brief. The parser is heuristic: quote verification checks that a string is at the stated offset, not that the inferred speaker or meaning is correct.

```text
index.html + css/*
  ├─ Input: paste/chat/email + local .txt/.md/.eml
  ├─ Review: citations, uncertainty, vague flags, contradictions
  ├─ Draft brief, checklist, questions, copy/export/print
  └─ Power Suite: reply integration, scope delta, proof, milestones, Studio Playbook
                         │
                         ▼
js/engine/intake.js → segment.js → extractors/* → classify.js
        → verify.js → contradictions.js → guardrail.js → questions.js
                         │
                         ▼
js/state.js — application state and undo history

js/data/* — extraction lexicons, questions, templates, Playbook schema
js/engine/milestones.js — verified facts → draft sign-off/change-request text
tests/* — Node built-in test runner

Runtime analysis: local · optional browser auto-save: off by default
```

## 2. Analysis pipeline

| Stage | Module | Behavior |
|---|---|---|
| **1. Normalize** | `js/engine/normalize.js` | Prepares input for analysis while retaining quote offsets into the text exposed to the pipeline. For `.eml`, the input UI first decodes common MIME text into visible readable text; offsets are relative to this displayed version, not original MIME bytes. |
| **2. Intake & segment** | `js/engine/intake.js`, `js/engine/segment.js` | Detects common chat/email structures, speaker labels and explicit role declarations. It masks recognised email headers, timestamps, quoted replies, signatures, and non-client/unknown turns with same-length spaces before extraction, preserving offsets into the displayed text. A role-free chat participant is inferred as client only when all other identified speakers are explicitly builders; a sole role-free email sender is treated as client. Other role-free structured turns remain unassigned. Local `.eml` decoding supports nested multipart text, quoted-printable/base64, UTF-8 encoded header words, HTML-to-text fallback, and skipping parts identified as attachments. |
| **3. Extract** | `js/engine/extractors/*` | Deterministic extractors produce deliverable, feature, constraint/money, date, responsibility, and definition-of-done candidates. They operate on recognised client text for structured chat/email input. |
| **4. Classify** | `js/engine/classify.js` | Marks candidates `Confirmed` or `Unclear` based on the supported vague, conditional, deferred, Studio Playbook, and exclusion rules. Negated deliverables/features are never `Confirmed`; explicit exclusions are withheld from confirmed scope, and detected removal mentions are distinguished from new scope. This stage cannot establish that role parsing or semantic interpretation is always correct. |
| **5. Verify** | `js/engine/verify.js` | Checks quote text against its source string and start/end offsets; invalid evidence is not accepted as a verified quote. Reply-integrated points retain the source message and offsets. |
| **5.5. Contradictions** | `js/engine/contradictions.js` | Detects supported conflict patterns (for example, competing dates/budgets, responsibility handoffs, and platform negations) and holds affected brief fields back when the conflict blocks a decision. |
| **6. Brief guardrail** | `js/engine/brief.js`, `js/engine/guardrail.js` | Builds brief fields from eligible verified facts, keeps unresolved/conflicted fields `To be confirmed`, and visibly distinguishes user edits/promotions from client wording. This is a product safeguard, not a proof that extraction is infallible. |
| **Questions & artifacts** | `js/engine/questions.js`, `js/engine/milestones.js` | Adds regular and mandatory Playbook questions. The milestone pack uses only eligible verified client/reply points; draft presence/count checks and phase names are labelled scaffolding. Clearly related client requirements and item-specific sign-off wording can refine a deliverable check; ambiguous requirements remain unassigned. Change-request text uses verified scope-delta quotes, lists removals under **Removed**, and leaves unknown commercial terms open. |

## 3. Input roles and citation coordinates

- **Plain text:** offsets refer to the string entered by the user.
- **Chat/email text:** offsets still refer to that full displayed string. Excluded regions are masked for extraction, not deleted.
- **`.eml`:** the local loader emits safe readable headers and a decoded text body into the input field. Quotes are verifiable against that visible decoded text. No raw-byte position mapping is claimed.
- **Speaker resolution:** explicit labels such as `Rahul (client)`, `Client - Rahul`, `Priya (freelancer)`, and `Me:` assign roles. A role-free chat participant is inferred as client only when all other identified speakers are explicitly builders; a sole role-free email sender is treated as client. Other ambiguous turns remain unassigned. A plain unstructured request is treated as the text the user supplied, not as a parsed speaker transcript. Common headings such as `Hello team:` and `Another thing:` are guarded against false speaker parsing.
- **Studio Playbook:** JSON is validated against a bounded versioned schema. Red-flag phrases are literal/boundary-aware and receive exact offsets. A flag can downgrade a candidate but cannot independently create a confirmed fact.

## 4. Milestone and change-request artifact rules

`buildMilestonePack()` selects client/reply items with verified source quotes and excludes user-promoted items. Contradicted fields are held back. Discovery, Review, and Handover are suggested phases; no date is assigned to a phase unless the source explicitly does so. A generic project deadline appears in a separate client-stated dates list. Each named deliverable gets a draft presence/count check; clearly related client requirements or item-specific sign-off wording can make that check more specific, while ambiguous ties and unsupported design/quality thresholds remain `To be confirmed`. Explicit exclusion quotes are listed separately and are not treated as requested deliverables.

`buildChangeOrderAddendum()` requires a detected scope delta and filters new asks, removals, and shifts by their verified follow-up quotes. Removals are reported under a dedicated **Removed** heading, not as constraints. The addendum is labelled proposed/not agreed and leaves price, schedule, acceptance, and approval fields open. It is a draft, not a contract or legal advice.

## 5. Technical decisions

| Decision | Rationale / boundary |
|---|---|
| Vanilla ES modules | No build step or product runtime dependency; shared modules can be run in Node tests and modern browsers. |
| Deterministic rule-based extraction | Keeps output reproducible and makes citation evidence inspectable; does not eliminate false negatives or semantic/role errors. |
| Same-length input masking | Allows structured-turn filtering without shifting offsets in the visible text. This applies after `.eml` has been decoded into displayed text. |
| Separate client facts from user edits | Human assumptions can be useful but must not be presented as client statements. |
| Studio Playbook JSON | Provides local portability for custom intake rules without network sync; session state is temporary unless opt-in auto-save is enabled. |
| Shareable URL fragment | Convenient read-only sharing; the fragment contains brief data and must be treated as shareable information. |

## 6. Runtime services, dependencies, and current tests

| Category | Shipped runtime | Development / verification |
|---|---|---|
| Network services | None used for analysis | Static hosting and GitHub Actions are deployment/development services |
| AI models | None | AI assistance is disclosed in the project submission report |
| npm dependencies | None declared | Node built-in `node:test` / `node:assert` |
| Test state (2026-12-13) | — | `npm test`: 151/151 pass; Live Proof engine: 29/29 pass under automated Node tests; browser QA is partial (reviewer-reported samples, `.eml` picker, Live Proof, desktop/mobile layout); drag-and-drop and accessibility interaction checks remain unverified |

## Rule 7 and development disclosure

The project disclosure identifies Pandrala Dharma Kovidh as sole builder and reports use of AI assistance during planning/development, including Arena.ai Agent Mode. Product runtime code does not call an AI model or external API. See `docs/SUBMISSION_REPORT.md` for the project's full disclosure.
