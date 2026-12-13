# Round 3 Feature Roadmap

Team Solo Sprint · Pandrala Dharma Kovidh

> This document records current implementation and verification honestly. It is not a claim of browser-verified completion or an external deployment.

## Current snapshot (2026-12-13)

- `npm test`: **155/155 passing** in the current working tree.
- The engine Live Proof function runs **29/29 checks** as part of automated Node tests.
- Syntax checks pass for edited JavaScript engines, UI, and tests.

- The generated single-file project bundle is `BriefReady_All_Project_Files.txt`.

## Delivered feature slices

### 1. Multi-format thread and file intake

- Paste structured WhatsApp/chat/email text, or load/drop local `.txt`, `.md`, and `.eml` files.
- Explicit roles and recognised email headers assign client/freelancer roles. A role-free participant can be inferred as client when all other identified speakers are explicitly builders (for example, a `Me:` chat counterpart); a sole role-free email sender is also treated as client. Other ambiguous structured turns remain unassigned. Plain, unstructured request text is treated as the request the user supplied.
- Common conversational headings are guarded against false speaker parsing. Recognised headers, quoted replies, signatures, timestamps, and non-client turns are masked where supported without shifting visible-text offsets.
- Local `.eml` support decodes common plain-text and nested multipart bodies, filters attachment parts, and decodes common UTF-8 encoded header words. It is not a complete MIME/email implementation; malformed or unusual messages and unsupported charsets may not decode as intended.

### 2. Milestone, acceptance, and change-order pack

- Discovery, Review, and Handover draft phases are built from verified facts. Dates remain distinct from phase dates; phase timing is not inferred.
- Every deliverable has a draft presence/count check. Client requirements and sign-off wording are attached only when the association with that deliverable is clear; ambiguous relationships and quality thresholds remain open for confirmation.
- Scope-change reporting separates verified additions, removals, and shifts. Removals appear under a dedicated **Removed** heading, not as constraints.
- Proposed addenda use verified quotes and leave price, schedule impact, approval, and unsupported acceptance terms `To be confirmed`.

### 3. Hinglish and local studio playbooks

- Expanded Hindi-English code-switch terms and Indian currency formats support extraction of common scope details.
- Hinglish logo/banner lists and content-handoff responsibilities have regression coverage.
- Studio Playbooks support local JSON import/export for custom red flags and mandatory questions.

## Automated regression coverage

`tests/round3.test.js` and `tests/reviewFixes.test.js` cover the Round 3 behavior, including:

- Role-free chat turns remain unassigned unless all other identified speakers are explicitly builders; a sole role-free email sender is treated as the client. Explicit labels preserve intended client/freelancer behavior.
- Common conversational headings not being interpreted as speaker labels; common nested multipart decoding, attachment filtering, UTF-8 encoded header words, and visible-text quote offsets.
- Exclusions and negation not being confirmed as requested scope; Hinglish deliverables and handoff responsibilities.
- Scope removals reported with verified follow-up quotes in **Removed**, distinct from additions and shifts.
- Acceptance requirements connected to the correct deliverable where cited unambiguously, while unrelated deliverables do not inherit them.

## Handoff notes

- Run `npm test` for the automated test suite.
- The live Chrome review covered analysis, draft recovery via refresh, reply deduplication, handoff, sharing, scope changes and Live Proof. See TESTING.md for remaining checks.
- Review original client messages and labels before using generated scope, acceptance, or change-request wording.

## Additional Round 3 release work

- Client agenda ranks mandatory and high-priority questions, skips answered and duplicate prompts, and shows conflict counts. Full preview includes all open questions and labelled author edits.
- Contact masking is on by default for this preview. Copy or download the exact preview independently of normal exports.
- Opt-in draft recovery includes edits and checklist progress. Undo restores the matching source and project lens. Repeated replies are rejected. Repeated analysis with unchanged settings retains edits.
- Share links have bounded decompression and oversized exports prompt a text download. Production Chrome checks and remaining gaps are recorded in the testing guide.
