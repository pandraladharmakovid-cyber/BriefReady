# BriefReady — Submission Report & Judge Guide

Updated 2026-12-12 to reflect the current repository. The previously hosted URL, if available, may not include these un-deployed working-tree changes.

- **Project:** BriefReady — Project Brief Review
- **Team:** Solo Sprint (team size 1)
- **Team leader / sole builder:** Pandrala Dharma Kovidh
- **Previously hosted app:** https://briefready-kappa.vercel.app/ (deployment of this Round 3 working tree has not been verified)
- **Repository:** https://github.com/pandraladharmakovid-cyber/BriefReady
- **Current automated verification:** `npm test` — **142/142 passing**; engine Live Proof function — **29/29 passing** in the automated Node test run. Browser review is partial: reviewer-reported Chromium checks cover samples, `.eml` file-picker, Live Proof, and desktop/mobile layout; drag-and-drop, keyboard/focus, and screen-reader behavior remain unverified.

## 1. Problem and users

Freelancers and small studios often receive informal requests through chat or email. Page counts, features, dates, budget, content ownership, and acceptance criteria can be left unstated. Guessing creates avoidable rework and scope disputes.

BriefReady helps freelance designers, developers, copywriters, small studios, and early-career builders turn a request into a reviewable draft brief. It extracts candidate requirements, cites the exact text it used, distinguishes confirmed wording from uncertain or missing decisions, and generates follow-up questions. The app is designed to avoid presenting unsupported details as client-confirmed facts; parser role and meaning assignments remain heuristic and require human review.

## 2. Workflow and Round 3 delivery

1. **Paste or load intake:** Paste plain text or copied WhatsApp/Slack/email threads, or choose/drop `.txt`, `.md`, and `.eml` files. Explicit labels identify roles. A role-free chat participant is inferred as client only when all other identified speakers are explicitly builders; a sole role-free email sender is treated as client. Other ambiguous speakers remain unassigned. Common email headers, quoted replies, signatures, timestamps, and non-client turns are excluded when recognised. `.eml` content is decoded locally, including nested multipart text; UTF-8 encoded header words are decoded and attachment parts ignored.
2. **Review evidence:** Deterministic extractors identify deliverables, features, constraints/budgets, dates, responsibilities, and done criteria. Exact quotes are verified against the displayed source text. Vague terms, contradictions, unassigned speakers, and missing decisions are surfaced for review.
3. **Create and refine a brief:** Build an editable brief, checklist, and prioritized questions. Manual user confirmations remain distinct from client statements; edits, undo, copy/download, and print are available.
4. **Protect the follow-up loop:** Use the Client Reply Integrator or Scope-Creep Detector to process later messages while preserving source-message quotes.
5. **Create project artifacts:** The Milestones & Sign-off tab drafts Discovery, Review, and Handover phases; adds a testable presence/count check per verified deliverable and clearly related client-stated requirements; lists constraints, dates, responsibilities, explicit exclusions, and open decisions; and leaves unspecified phase dates/thresholds as `To be confirmed`. A detected delta can generate a proposed change-request addendum with additions, removals under **Removed**, and shifts separated; costs, revised schedules, and approval remain for the parties to complete.
6. **Customize studio review:** Import/export a local, versioned Studio Playbook JSON file with custom red-flag phrases and mandatory intake questions. Custom flags can cause a relevant candidate to be marked `Unclear`; they cannot confirm scope.

| Round 3 improvement | Main files | Focused evidence |
|---|---|---|
| Multi-format intake and role-aware thread parsing | `js/engine/intake.js`, `js/engine/segment.js`, `js/ui/inputPane.js` | `tests/round3.test.js` and `tests/reviewFixes.test.js` cover explicit roles, unassigned unknown speakers, false-heading guards, signatures, nested multipart/encoded headers, attachment skipping, and quote offsets. |
| Milestone, acceptance-criteria, and change-order pack | `js/engine/milestones.js`, `js/engine/scopeCreep.js`, `js/ui/powerSuite.js` | Tests cover verified provenance, context-related acceptance checks, client dates, exclusions, removed-scope reporting, open values, and detector-backed addendum quotes. |
| Hinglish support and Studio Playbooks | `js/data/lexicons.js`, `js/data/vagueTerms.js`, `js/data/playbooks.js`, `js/engine/classify.js`, `js/engine/questions.js` | Tests cover English/Hinglish exclusions, logo/banner extraction, content handoffs, money phrases, versioned JSON validation, custom phrase offsets, candidate downgrades, and mandatory questions. |

The same regression file covers reviewed gaps for business-card/brochure lists and common named pages. The existing Power Suite also includes contradiction checks, client reply integration, scope detection, project-type templates, a shareable URL-fragment view, and an engine proof runner.

## 3. Verification and boundaries

- **Node suite:** 142 tests pass in the current working tree (`npm test`).
- **Engine Live Proof:** 29 checks pass when called by the test suite. This is not a claim of a new manual browser session.
- **Browser QA:** Partial checks are reviewer-reported: samples, `.eml` file-picker, Live Proof, and desktop/mobile layout in Chromium. Drag-and-drop, keyboard/focus behavior, screen-reader announcements, and the new Removed UI section still need verification. This agent update did not independently run Chromium.
- **Privacy:** Runtime analysis is local. The app does not send request text to a backend. Opt-in auto-save uses browser storage; the share URL fragment contains brief data and should be treated as shareable.
- **Parser limits:** The parser is heuristic, not a full conversation or natural-language understanding system. Limited role inference covers a role-free participant opposite explicitly identified builders and a sole role-free email sender; other ambiguous turns stay unassigned. Citation verification proves a substring match, not that the text was interpreted correctly.
- **Email limits:** `.eml` support covers common plain-text and nested multipart/MIME cases, UTF-8 encoded header words, and attachment skipping; it is not a full RFC-compliant mail client. Citation offsets refer to the decoded text shown in the editor, not raw MIME bytes.
- **Milestone limits:** Presence/count acceptance checks are draft scaffolding; they do not invent design/quality thresholds. The sign-off pack is not a contract or legal advice.

See [TESTING.md](TESTING.md) for the full current coverage map and browser QA checklist, [PRIVACY.md](PRIVACY.md) for local-data handling, [A11Y.md](A11Y.md) for the existing static accessibility audit, and [ROUND3_ROADMAP.md](ROUND3_ROADMAP.md) for limits and possible future work.

## 4. Quick demo guide

1. Paste or choose a sample request. Use a chat transcript with `Rahul (client):` and `Priya (freelancer):` to show role isolation; inspect the original text beside its citations.
2. Drop a small `.eml` containing a nested multipart plain-text body, an attachment, and a quoted reply; confirm the visible decoded text and that the attachment/old quote is not extracted as current client scope.
3. Open **Milestones & Sign-off**. Show each verified deliverable's draft check, the separate client-stated date list, explicit out-of-scope wording, and `To be confirmed` phase dates.
4. Open **Scope-Creep Detector**, analyse a follow-up with a new ask and a removed item, and generate the proposed addendum. Show the item under **Removed**, separate from constraint shifts, and note that fee and schedule impact are not inferred.
5. Open **Studio Playbook**, add/export or import a JSON file with a red-flag phrase and mandatory question, then verify that the flag downgrades a candidate and the question appears in the intake list.
6. Run `npm test`; report the live result rather than assuming browser behavior has also been verified.

## 5. Contribution and tooling disclosure

The repository's existing project disclosure identifies Pandrala Dharma Kovidh as the sole contributor. Runtime code has no external API or AI-model dependency. AI coding/documentation assistance, including Arena.ai Agent Mode, was used during development; product decisions, rules, and test review remain the contributor's responsibility. Static hosting, GitHub, GitHub Actions, Node.js, and browser-local APIs are development/deployment tools rather than analysis services.
