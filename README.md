# BriefReady — Project Brief Review

> **Know what the client actually said.** BriefReady turns a request, chat, or email into a cautious draft brief with exact quotes, uncertainty labels, open questions, and scope-change support.

BriefReady is a static, browser-local application. It uses deterministic parsing rules—not a runtime AI service or server—to extract candidate facts. A quote can be shown as client wording only when its offsets verify against the analysed text; role parsing and language extraction remain heuristic, so review the original before sending or signing anything.

**Current working-tree verification (2026-12-12):** `npm test` — **131/131 passing**. The engine's Live Proof runner — **29/29 checks passing** when invoked from the automated Node tests. These figures describe the current repository test run, not a browser QA or a new deployment.

## Run locally

No package installation is required for tests or the static app.

```bash
npm test
python3 -m http.server 8080
```

Then open `http://localhost:8080`. The optional `npm start` script uses `npx http-server` and may fetch that development server package if it is not already cached; the application itself has no runtime dependencies.

## What it does

- **Paste or load local intake:** Paste a request or copied WhatsApp/Slack/email thread, or choose/drop a `.txt`, `.md`, or `.eml` file. `.eml` MIME decoding happens locally; plain-text parts are preferred, with quoted-printable/base64 support and an HTML-to-text fallback. Email headers, quoted replies, signatures, non-client turns, and chat timestamps are excluded from extraction where recognised. Quotes retain offsets into the visible analysed text.
- **Separate speaker roles conservatively:** Explicit labels such as `Priya (freelancer)`, `Freelancer - Priya`, `Client:`, and `Me:` are recognised. When names have no explicit role, the first speaker can be treated as the client and later unassigned speakers are excluded rather than confirmed. Ambiguous transcripts should be checked manually.
- **Review with evidence:** Deterministic extractors find deliverables (including common pages, logos, business cards, and brochures), features, money/constraints, dates, responsibilities, and done criteria. Items are classified `Confirmed` or `Unclear`; missing rubric decisions remain `To be confirmed`. Conflicts, vague wording, and Studio Playbook red flags create questions rather than inventing answers.
- **Edit and export:** Create a draft brief, checklist, and prioritized intake questions; use manual review controls, undo, chat/email reply templates, copy/download, and print.
- **Milestones & Sign-off:** Create Discovery, Review, and Handover draft phases from verified client/reply facts. Each confirmed deliverable gets a testable draft presence/count check. Client-stated dates are shown separately; phase dates, unsupported thresholds, and absent details remain `To be confirmed` rather than assigning a project date to a phase. Explicit out-of-scope wording is listed separately.
- **Change-request addendum:** After the existing Scope-Creep Detector finds a verified new ask or shift, create/copy/download a proposed addendum with exact follow-up quotes. Price, revised timing, and added-work acceptance terms are left `To be confirmed`; the draft is not an approval or contract.
- **Studio Playbooks:** Add custom literal red-flag phrases and mandatory questions. Import/export a versioned local `.json` file. Custom flags are offset-verified and can downgrade related candidates to `Unclear`; they do not confirm facts. No upload occurs. Session state is temporary unless the existing opt-in browser auto-save is enabled.
- **Existing Power Suite:** Client Reply Integrator, Scope-Creep Detector, contradiction checks, project-type templates, shareable brief link, and Live Proof/self-tests.

## Round 3 implementation and regression coverage

| Improvement | Delivered behavior | Main code/tests |
|---|---|---|
| Multi-format thread/file intake | Pasted chat/email, local `.txt`/`.md`/`.eml`, named role formats, quote/signature/header filtering, exact offsets, conservative handling of unknown speakers. | `js/engine/intake.js`, `js/engine/segment.js`, `js/ui/inputPane.js`, `tests/round3.test.js` |
| Milestone, acceptance, and change-request pack | Discovery/Review/Handover, per-deliverable draft checks, verified constraints/dates, explicit exclusions, open `To be confirmed` items, and detector-triggered proposed addendum. | `js/engine/milestones.js`, `js/ui/powerSuite.js`, `tests/round3.test.js` |
| Hinglish and Studio Playbooks | Expanded code-switch/vague vocabulary and Indian currency phrasing; local JSON import/export for red flags and mandatory questions. | `js/data/lexicons.js`, `js/data/vagueTerms.js`, `js/data/playbooks.js`, `tests/round3.test.js` |

The regression suite also covers the issues raised in the supplied review: named freelancer turns must not become client scope; email quote/signature handling; list extraction for business cards, brochures, and common page names; currency-span boundaries; and stale documentation claims.

## Trust, privacy, and limitations

- Runtime analysis is local and deterministic; no brief content is sent to a server by the app.
- Exact quote verification proves a substring and offset, **not** that the parser understood speaker intent or context correctly. Human confirmation and review remain necessary.
- Role labels, copied chat layouts, signatures, quote markers, and informal Hinglish have heuristic coverage, not universal format/language support. Unrecognised turns may be excluded or missed.
- `.eml` support is a lightweight local decoder for common text/plain, multipart text/plain, quoted-printable, and base64 cases—not a full RFC-compliant mail client. Citations refer to the decoded readable text shown in the input, not byte offsets in the original MIME file.
- Milestone checks are scaffolding unless the client supplied a verified acceptance phrase. This pack is a draft, not legal advice or a contract.
- The browser share link contains brief data in its URL fragment; treat it as shareable information.

See [FEATURES.md](FEATURES.md), [docs/ROUND3_ROADMAP.md](docs/ROUND3_ROADMAP.md), [docs/TESTING.md](docs/TESTING.md), [docs/PRIVACY.md](docs/PRIVACY.md), and [docs/A11Y.md](docs/A11Y.md) for details. A UTF-8 text bundle of the project files is also provided as [`BriefReady_All_Project_Files.txt`](BriefReady_All_Project_Files.txt) (excluding Git metadata and the bundle itself).
