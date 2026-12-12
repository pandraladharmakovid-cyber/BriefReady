# Testing and Verification

Updated 2026-12-12. Counts below are from the current repository working tree.

## Current automated results

| Check | Result |
|---|---|
| `npm test` (`node --test tests/*.test.js`) | **131 passed · 0 failed** |
| In-app engine proof (`runLiveSelfTestSuite()`) | **29 passed · 0 failed** when run by the automated Node tests |
| Runtime privacy scan | Passes: no shipped network APIs or external URLs; browser storage remains in the opt-in storage module |
| New Round 3 UI in a browser | **Not yet browser-tested end to end**; Node tests do not prove drag/drop, focus, responsive layout, or file-picker behavior |

The Live Proof figure is the result of executing the proof function in the test environment. It should not be described as a recent manual browser session.

## Coverage map

| Test file | Main checks |
|---|---|
| `tests/round3.test.js` | Role-labelled and ambiguous chat turns; Slack-style blocks; email headers, quoted replies, signatures, and `.eml` plain/multipart encodings; exact quote offsets; list extraction for logos/business cards/brochures/pages; Hinglish and Indian currency cases; Studio Playbook validation/import-export and classifier/question wiring; milestone provenance, acceptance checks, dates, exclusions; proposed change-request content. |
| `tests/citations.test.js` | Exact substring citations and verified confirmed points on the existing request fixtures. |
| `tests/guardrail.test.js` | Confirmed-only brief sources, `To be confirmed` placeholders, and no unverified source or vague term in confirmed brief fields. |
| `tests/contradictionsAndTemplates.test.js` | Budget/date/platform/responsibility conflict cases, sequential milestone false-positive checks, templates, and budget hedge regressions. |
| `tests/extractors.test.js` | Deliverables, constraints, dates, responsibilities, question generation, and deterministic output over fixture cases. |
| `tests/vagueTerms.test.js` | Exact offsets, word boundaries, phrase matching, overlap handling, and dictionary completeness. |
| `tests/sTierModules.test.js` | Scope-Creep Detector, client reply integration, live proof verifier, share-hash round trips, and 29-check engine suite. |
| `tests/reclassify.test.js` | User promotions/edits remain distinct from client facts; rebuilding and undo behavior. |
| `tests/a11y.test.js` | WCAG 2.1 AA contrast pairs, semantic landmarks, reduced-motion marker, static element-ID wiring, and sample citation proof. This is static/engine coverage, not browser-based accessibility testing. |
| `tests/privacy.test.js` | Static privacy checks over shipped JavaScript and HTML. |

## Important regression cases covered

- `Rahul: ...` followed by an unlabelled `Priya: ...` does not treat the second speaker's proposal as client-confirmed scope.
- Explicit role variants such as `Priya (freelancer)`, `Freelancer - Priya`, and `Client:` / `Freelancer:` are covered.
- Builder-only transcripts do not create client-confirmed points.
- Email headers, quoted reply text, and signature endings are excluded from extraction while exact quotes remain valid against the displayed input.
- Local `.eml` decoding is covered for quoted-printable and base64 text, including a multipart/alternative message. This is not full RFC/MIME conformance testing.
- Out-of-scope wording is kept out of confirmed deliverables and displayed separately in the milestone pack.
- Generic project dates are not silently assigned to a Discovery/Review/Handover phase; phase dates stay `To be confirmed` unless explicitly assigned.
- Draft acceptance checks are tied to a verified deliverable quote. Unsupported quality thresholds, prices, and revised schedules remain `To be confirmed`.
- Currency spans retain suffixes such as `INR` / `Rs.`; hedged or competing amounts remain unclear or trigger the existing budget conflict logic.
- Custom Studio Playbook red-flag phrases preserve exact offsets, cannot confirm requirements, and mandatory questions remain in generated questions.

## Browser QA still outstanding

Before calling the UI fully verified, manually or with browser automation test:

1. Choose and drag/drop `.txt`, `.md`, and `.eml` files, including invalid and oversized files.
2. Inspect decoded `.eml` input and verify a clicked quote scrolls to the displayed exact text.
3. Exercise every new Power Suite tab at desktop and narrow mobile widths; verify no overflow or hidden controls.
4. Import/export a Studio Playbook, add/remove terms/questions, and confirm reanalysis and opt-in persistence behavior.
5. Generate a scope delta and change-order addendum, then change the baseline/follow-up and confirm stale drafts are cleared.
6. Check keyboard navigation, live announcements, and screen-reader labels for new forms/tabs.

The implementation tests and current Node results are evidence of parser/engine behavior only; they are not a substitute for these UI checks.
