# BriefReady — Project Brief Review

> **Know what the client actually said.** BriefReady turns a request, chat, or email into a cautious draft brief with exact quotes, uncertainty labels, open questions, and scope-change support.

BriefReady is a static, browser-local application. It uses deterministic parsing rules—not a runtime AI service or server—to extract candidate facts. A quote can be shown as client wording only when its offsets verify against the analysed text; role parsing and language extraction remain heuristic, so review the original before sending or signing anything.

**Current working-tree verification (2026-12-13):** `npm test` — **165/165 passing**. The engine's Live Proof runner — **29/29 checks passing** in the automated Node tests.

## Run locally

Use Node.js 22 and Python 3. The core tests and static app have no package dependencies. Run these commands from a terminal. On Windows, replace python3 with py.

```bash
git clone https://github.com/pandraladharmakovid-cyber/BriefReady.git
cd BriefReady
npm test
python3 -m http.server 8080
```

Then open `http://localhost:8080`. The optional `npm start` script uses `npx http-server` and may fetch that development server package if it is not already cached; the application itself has no runtime dependencies.

## Try it in 90 seconds

1. Open [BriefReady](https://briefready-kappa.vercel.app/) and choose **WhatsApp / Hinglish**. Check the speaker counts and click a quote to find its original words.
2. In **Your draft brief**, expand **Client agenda & handoff**. The short version keeps every mandatory question and fills up to three places by priority. Turn on draft fields for the full list. Review the preview before downloading.
3. In **Scope-Creep Detector**, load the sample follow-up and create an addendum. Check the proposed changes in **Milestones & Sign-off**. Run **Live Proof** to verify the evidence.
4. For a real project, use explicit speaker labels, then review the original. Enable auto-save only on a trusted device. Changing the project lens or Playbook can regenerate the draft. Use Undo or export first.

[Product report](docs/BriefReady_Round3.pdf) · [Testing guide](docs/TESTING.md) · [Roadmap](docs/ROUND3_ROADMAP.md)

## What it does

- **Paste or load local intake:** Paste a request or copied WhatsApp/Slack/email thread, or choose/drop a `.txt`, `.md`, or `.eml` file. `.eml` MIME decoding happens locally; nested multipart bodies prefer decoded `text/plain`, UTF-8 encoded header words are decoded, and parts marked as attachments are ignored. Quoted-printable/base64 and an HTML-to-text fallback are supported. Email headers, quoted replies, recognised signatures, non-client turns, and chat timestamps are excluded from extraction where recognised. Quotes retain offsets into the visible analysed text.
- **Separate speaker roles conservatively:** Explicit labels such as `Rahul (client)`, `Priya (freelancer)`, `Freelancer - Priya`, `Client:`, and `Me:` are recognised. A role-free participant can be inferred as the client only when all other identified speakers are explicitly builders (for example, a `Me:` chat counterpart); a sole role-free email sender is also treated as the client. Other ambiguous speakers remain unassigned. Common conversational headings such as `Hello team:` and `Another thing:` are not treated as speaker names. Plain unstructured request text is treated as the request the user supplied. Review ambiguous transcripts before relying on their contents.
- **Review with evidence:** Deterministic extractors find deliverables (including common pages, logos, business cards, and brochures), features, money/constraints, dates, responsibilities, and done criteria. Items are classified `Confirmed` or `Unclear`; missing rubric decisions remain `To be confirmed`. Conflicts, vague wording, and Studio Playbook red flags create questions rather than inventing answers.
- **Edit and export:** Create a draft brief, checklist, and prioritized intake questions; use manual review controls, undo, chat/email reply templates, copy/download, and print.
- **Milestones & Sign-off:** Create Discovery, Review, and Handover draft phases from verified client/reply facts. Each confirmed deliverable gets a draft presence/count check plus any verified requirement clearly tied to it; item-specific client sign-off wording is not copied onto unrelated deliverables. Client-stated dates are shown separately; phase dates and unsupported thresholds remain `To be confirmed`. Explicit exclusions are listed separately.
- **Change-request addendum:** After the Scope-Creep Detector finds verified additions, removals, or shifts, create/copy/download a proposed addendum with exact follow-up quotes. Removals have their own **Removed** heading rather than appearing as constraints. Price, revised timing, and added-work acceptance terms remain `To be confirmed`; the draft is not an approval or contract.
- **Studio Playbooks:** Add custom literal red-flag phrases and mandatory questions. Import/export a versioned local `.json` file. Custom flags are offset-verified and can downgrade related candidates to `Unclear`; they do not confirm facts. No upload occurs. Session state is temporary unless the existing opt-in browser auto-save is enabled.
- **Existing Power Suite:** Client Reply Integrator, Scope-Creep Detector, contradiction checks, project-type templates, shareable brief link, and Live Proof/self-tests.

## Round 3 implementation and regression coverage

| Improvement | Delivered behavior | Main code/tests |
|---|---|---|
| Multi-format thread/file intake | Pasted chat/email, local `.txt`/`.md`/`.eml`, explicit role labels only, unknown-speaker masking, false-heading guards, nested multipart decoding, UTF-8 encoded header words, attachment filtering, and exact offsets. | `js/engine/intake.js`, `js/engine/segment.js`, `js/ui/inputPane.js`, `tests/round3.test.js`, `tests/reviewFixes.test.js` |
| Milestone, acceptance, and change-request pack | Discovery/Review/Handover, per-deliverable draft checks with clearly related client requirements, explicit exclusions, removals under **Removed**, open `To be confirmed` items, and detector-triggered proposed addendum. | `js/engine/milestones.js`, `js/engine/scopeCreep.js`, `js/ui/powerSuite.js`, `tests/reviewFixes.test.js` |
| Hinglish and Studio Playbooks | Expanded code-switch/vague vocabulary and Indian currency phrasing; Hinglish logo/banner extraction and content-handoff responsibilities; local JSON import/export for red flags and mandatory questions. | `js/data/lexicons.js`, `js/data/vagueTerms.js`, `js/data/playbooks.js`, `tests/round3.test.js`, `tests/reviewFixes.test.js` |

Regression coverage includes English/Hinglish exclusions, conservative role-free speaker inference and ambiguous-speaker masking, conversational headings such as `Hello team:` and `Another thing:`, requests following “Thanks,” nested multipart `.eml` decoding with attachments ignored, UTF-8 encoded header words, negated platform preferences, scope removals, and item-specific acceptance checks.

## Trust, privacy, and limitations

- Mark tentative work with “Nice to have:” or “Optional:”. Use bullets for multi-line lists and “Must have:” for required work. Optional follow-ups stay separate from proposed change orders. Always review the interpretation and masked text before sending.

- Common email and phone masking applies only to the handoff preview and its copy/download actions. Names, addresses and unusual contacts may remain. Long numeric IDs may be masked. The regular Share link contains unmasked draft data.
- Intake files are limited to 2 MiB. Split decoded requests, replies and follow-ups above 30,000 characters. Use text export if a link exceeds the size or field limits.
- Auto-save covers analysed drafts and committed edits. Turning it off removes the saved draft. Clear workspace is undoable in the current tab. Close the tab to drop in-memory history.

- Runtime analysis is local and deterministic; no brief content is sent to a server by the app.
- Exact quote verification proves a substring and offset, **not** that the parser understood speaker intent or context correctly. Human confirmation and review remain necessary.
- Role labels, copied chat layouts, signatures, quote markers, and informal Hinglish have heuristic coverage, not universal format/language support. Unrecognised turns may be excluded or missed.
- `.eml` support is a lightweight local decoder for common nested multipart, text/plain, quoted-printable/base64, UTF-8 encoded-header, and attachment-filtering cases—not a full RFC-compliant mail client. Citations refer to the decoded readable text shown in the input, not byte offsets in the original MIME file.
- Milestone checks are scaffolding unless the client supplied verified acceptance wording clearly tied to a deliverable. This pack is a draft, not legal advice or a contract.
- The browser share link contains brief data in its URL fragment; treat it as shareable information.

See [FEATURES.md](FEATURES.md), [docs/ROUND3_ROADMAP.md](docs/ROUND3_ROADMAP.md), [docs/TESTING.md](docs/TESTING.md), [docs/PRIVACY.md](docs/PRIVACY.md), and [docs/A11Y.md](docs/A11Y.md) for details. A UTF-8 text bundle of the project files is also provided as [`BriefReady_All_Project_Files.txt`](BriefReady_All_Project_Files.txt) (excluding Git metadata and the bundle itself).
