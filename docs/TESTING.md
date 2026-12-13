# Testing and Verification

Updated 2026-12-13. Counts below are from the current repository working tree.

## Current automated results

| Check | Result |
|---|---|
| `npm test` (`node --test tests/*.test.js`) | **165 passed · 0 failed** |
| In-app engine proof (`runLiveSelfTestSuite()`) | **29 passed · 0 failed** when run by the automated Node tests |
| Runtime privacy scan | Passes: no shipped network APIs or external URLs; browser storage remains in the opt-in storage module |




## Production browser review · 13 December 2026

On the Vercel app at merge 27c3f97, Chrome accepted Ctrl+Enter for a labelled client and freelancer thread. The business card, logo and brochure appeared in scope. The freelancer quote of 60k stayed out. An edited email appeared as [email] in the handoff, while the original edit and checklist progress survived refresh with auto-save enabled. Disabling it and refreshing opened an empty workspace. Both keyboard and pointer checklist updates were observed.

A repeated 50k INR reply left two messages including the original. Sample scope changes generated a proposed addendum. The Hinglish sample excluded one builder turn. The handoff download started, the compressed read-only preview opened and closed, and Live Proof passed 29/29.

The optional Python browser suite runs separately in CI. Its full result was unavailable during release review. To reproduce locally, keep the README server running and in a second terminal run the following in a virtual environment.

```bash
python -m pip install playwright==1.51.0
python -m playwright install chromium
python tests/browser_smoke.py
```

The previous Chrome review also verified Playbook export, reset and reimport. Physical phones, screen readers, drag and drop and other browsers need independent verification.

## Coverage map

| Test file | Main checks |
|---|---|
| `tests/reviewFixes.test.js` | English/Hinglish exclusions for deliverables and features; role-free chat/email role resolution; conversational headings do not become false chat logs; request lines after “Thanks”; nested multipart `.eml`, attachment filtering, UTF-8 encoded headers; Hinglish deliverables/responsibilities; negated WordPress; removal reporting; item-specific acceptance checks. |
| `tests/round3.test.js` | Explicit role-labelled chat and email; ambiguous turns; Slack-style blocks; email headers, quoted replies, signatures, and `.eml` transfer encodings; exact quote offsets; list extraction for logos/business cards/brochures/pages; Hinglish and Indian currency cases; Studio Playbook validation/import-export and classifier/question wiring; milestone provenance, acceptance checks, dates, exclusions; proposed change-request content. |
| `tests/citations.test.js` | Exact substring citations and verified confirmed points on the existing request fixtures. |
| `tests/guardrail.test.js` | Confirmed-only brief sources, `To be confirmed` placeholders, and no unverified source or vague term in confirmed brief fields. |
| `tests/contradictionsAndTemplates.test.js` | Budget/date/platform/responsibility conflict cases, sequential milestone false-positive checks, templates, budget hedge regressions, and role-labelled Hinglish chat. |
| `tests/extractors.test.js` | Deliverables, constraints, dates, responsibilities, question generation, and deterministic output over fixture cases. |
| `tests/vagueTerms.test.js` | Exact offsets, word boundaries, phrase matching, overlap handling, and dictionary completeness. |
| `tests/sTierModules.test.js` | Scope-Creep Detector, client reply integration, live proof verifier, share-hash round trips, and 29-check engine suite. |
| `tests/reclassify.test.js` | User promotions/edits remain distinct from client facts; rebuilding and undo behavior. |
| `tests/a11y.test.js` | WCAG 2.1 AA contrast pairs, semantic landmarks, reduced-motion marker, static element-ID wiring, and sample citation proof. This is static/engine coverage, not browser-based accessibility testing. |
| `tests/handoff.test.js` | Priorities, masking, duplicates, restoration, storage and compressed data limits. |
| `tests/privacy.test.js` | Static privacy checks over shipped JavaScript and HTML. |

## Important regression cases covered

- Explicit role variants such as `Rahul (client)`, `Priya (freelancer)`, `Freelancer - Priya`, and `Client:` / `Me:` identify speakers. A role-free chat participant is inferred as client only when all other identified speakers are explicitly builders; a sole role-free email sender is treated as client. Other ambiguous turns remain unassigned.
- Common headings such as `Hello team:` and `Another thing:` are treated as ordinary text, not guessed speaker labels.
- Negated/excluded deliverables and features in English and Hinglish are not left `Confirmed`, including a feature that is requested and explicitly rejected later in the text.
- Email headers, quoted reply text, and recognised signature endings (including job titles such as `Director, Acme Website Design` followed by contact details) are excluded while request text following “Thanks” is retained and exact quotes stay valid against the displayed input.
- Local `.eml` decoding covers quoted-printable, base64, nested multipart text/plain selection, UTF-8 encoded header words, and skipping MIME parts marked as attachments. This is not full RFC/MIME conformance testing.
- Out-of-scope and removal wording stays out of confirmed deliverables. Scope removals receive a verified change quote and appear under **Removed**, separate from additions and constraint shifts.
- Generic project dates are not silently assigned to a Discovery/Review/Handover phase; phase dates stay `To be confirmed` unless explicitly assigned.
- Draft acceptance checks use verified requirements only when their relationship to a deliverable is clear. Item-specific sign-off wording is not copied to unrelated deliverables; unsupported quality thresholds, prices, and revised schedules remain `To be confirmed`.
- Hinglish `logo aur banner banana hai` yields both items; `content hum denge` is classified as a responsibility, not a deliverable.
- Negated WordPress preferences do not create a positive `Platform: WordPress`; an explicitly requested alternative platform remains eligible.
- Currency spans retain suffixes such as `INR` / `Rs.`; hedged or competing amounts remain unclear or trigger the existing budget conflict logic.
- Custom Studio Playbook red-flag phrases preserve exact offsets, cannot confirm requirements, and mandatory questions remain in generated questions.

## Browser QA follow-up

Use these checks for wider device and regression coverage.



1. Choose and drag/drop `.txt`, `.md`, and `.eml` files, including invalid and oversized files.
2. Inspect decoded `.eml` input and verify a clicked quote scrolls to the displayed exact text.
3. Exercise every Power Suite tab at desktop and narrow mobile widths; verify no overflow or hidden controls.
4. Import/export a Studio Playbook, add/remove terms/questions, and confirm reanalysis and opt-in persistence behavior.
5. Generate a scope delta containing an addition, a removal, and a shift; verify the UI places the removal under **Removed** and the addendum keeps it separate from constraints.
6. Change the baseline/follow-up and confirm stale drafts are cleared.
7. Check keyboard navigation, live announcements, focus states, and screen-reader labels for forms/tabs.

The implementation tests and Node results are evidence of parser/engine behavior only; they are not a substitute for these UI checks.

## Handoff regression checks

The four new Node cases preserve labelled price ranges and dates, mask phone numbers ending in zeros and keep "Must have" headings with the current speaker. The browser script also checks the preview and reimports its exported Playbook after reset.

## Optional scope and budget checks

Ten additional regression cases cover currency-free labelled ranges, phone masking, optional headings and lists, sentence boundaries, chat roles, page counts, reply confirmation and change-order handling. Include only agreed deliverables in the checklist. Optional asks require a follow-up question. Editing a follow-up invalidates its previous comparison.
