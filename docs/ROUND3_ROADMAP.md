# Round 3 Feature Roadmap

Team Solo Sprint · Pandrala Dharma Kovidh

> This document records current implementation and verification honestly. It is not a claim of browser-verified completion or an external deployment.

## Current snapshot (2026-12-12)

- `npm test`: **141/141 passing** in the current working tree.
- The engine Live Proof function runs **29/29 checks** as part of automated Node tests.
- Syntax checks pass for edited JavaScript engines, UI, and tests.
- **Browser QA: not performed.** Node tests do not verify drag/drop, file-picker behavior, responsive layout, focus management, or screen-reader interactions.
- The generated single-file project bundle is `BriefReady_All_Project_Files.txt`.

## Delivered feature slices

### 1. Multi-format thread and file intake

- Paste structured WhatsApp/chat/email text, or load/drop local `.txt`, `.md`, and `.eml` files.
- Only explicit roles and recognised email headers assign client/freelancer roles. Speaker order or being the sole sender never makes an unlabelled speaker the client; role-free structured turns remain unassigned. Plain, unstructured request text is treated as the request the user supplied.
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

- Role-free multi-speaker chats, repeated single-speaker chat logs, and role-free email senders remaining unassigned; explicit labels preserve intended client/freelancer behavior.
- Common conversational headings not being interpreted as speaker labels; common nested multipart decoding, attachment filtering, UTF-8 encoded header words, and visible-text quote offsets.
- Exclusions and negation not being confirmed as requested scope; Hinglish deliverables and handoff responsibilities.
- Scope removals reported with verified follow-up quotes in **Removed**, distinct from additions and shifts.
- Acceptance requirements connected to the correct deliverable where cited unambiguously, while unrelated deliverables do not inherit them.

## Handoff notes

- Run `npm test` for the automated test suite.
- Browser-based QA remains outstanding; validate file-picker/drop behavior, keyboard and focus flow, responsive presentation, and screen-reader announcements before claiming end-to-end verification.
- Review original client messages and labels before using generated scope, acceptance, or change-request wording.
