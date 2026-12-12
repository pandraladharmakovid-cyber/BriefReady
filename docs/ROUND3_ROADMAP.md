# Round 3 — Delivered Work, Verification, and Known Limits

Updated 2026-12-12. This document describes the current repository state; it does not claim a new deployment or browser end-to-end run.

## Verification snapshot

- `npm test`: **131/131 passing** in the current working tree.
- `runLiveSelfTestSuite()`: **29/29 passing** when invoked by the automated Node tests.
- `node --check` and focused probes were used during implementation. No browser-based end-to-end QA has been completed for the new Round 3 UI.

## The three Round 3 improvements

| Improvement | Implementation | Evidence / safety behavior |
|---|---|---|
| **1. Multi-format thread and file intake** | `js/engine/intake.js`, `js/engine/segment.js`, `js/ui/inputPane.js`, `js/ui/originalView.js` | Paste WhatsApp/chat, Slack-like, or email text; load/drop local `.txt`, `.md`, and `.eml`. Recognised speaker roles include `Priya (freelancer)`, `Freelancer - Priya`, and explicit Client/Freelancer labels. Unlabelled second speakers are excluded rather than treated as confirmed client scope. Common email header blocks, quoted replies, signatures, and timestamps are masked without shifting offsets. `.eml` text is decoded locally before being shown and analysed. Focused regression tests verify role isolation and quotes against the visible source text. |
| **2. Milestone, acceptance, and change-order pack** | `js/engine/milestones.js`, `js/ui/powerSuite.js`, `index.html`, `css/components.css` | The Milestones & Sign-off tab generates Discovery, Review, and Handover phases; includes verified client/reply deliverables, constraints, dates, responsibilities, explicit out-of-scope statements, and open decisions. Each verified deliverable receives a testable draft presence/count check. Project-level dates are shown separately and are not mapped to a phase; phase dates and unspecified acceptance thresholds remain `To be confirmed`. The existing Scope-Creep Detector can produce a proposed change-request addendum using verified follow-up quotes; price and schedule impacts remain `To be confirmed`. |
| **3. Hinglish and Studio Playbooks** | `js/data/lexicons.js`, `js/data/vagueTerms.js`, `js/data/playbooks.js`, `js/engine/classify.js`, `js/engine/questions.js`, `js/ui/powerSuite.js` | Expanded code-switch/vague phrases and Indian currency handling (including `thoda modern`, `50k INR`, `1.5 lakh`, and `kal tak`). Studio Playbooks support bounded, versioned local JSON import/export of custom red-flag phrases and mandatory questions. Custom terms are literal, boundary-aware, and offset-verified; a relevant red flag can downgrade an extracted candidate to `Unclear` but cannot confirm it. |

## Review findings addressed

`tests/round3.test.js` locks down regression cases raised in the supplied review:

- Named or explicit freelancer messages must not enter client-confirmed scope; unknown subsequent speakers remain unassigned/excluded.
- Email headers, quoted reply blocks, signatures, and common `.eml` transfer encodings are handled without shifting citations in the displayed, decoded text.
- Common list forms for logos, business cards, brochures, and Home/About/Contact pages are tested.
- Currency spans preserve suffixes such as `INR` and `Rs.`; competing budget figures remain subject to conflict checks.
- Playbook import/export, custom red-flag offsets, mandatory-question wiring, milestone provenance, exclusions, and change-order quotes are covered.

## Other integrated modules

- `js/engine/scopeCreep.js` and `js/ui/powerSuite.js`: follow-up delta detection and a draft scope-check reply.
- `js/engine/replyIntegrator.js`: client reply integration with source-message provenance.
- `js/engine/proof.js`: citation/guardrail verifier and 29-check benchmark runner.
- `js/engine/contradictions.js`: supported conflict patterns that hold affected brief fields back.
- `js/data/templates.js`: optional project-type rubric prompts.
- `js/utils/shareHash.js`: shareable brief encoded in a URL fragment; the fragment itself contains the brief and should be treated as shareable data.

## Honest limits

- Parsing is deterministic and heuristic, not a complete natural-language or conversation-understanding system. An exact citation confirms only that the quote is present at the stated offsets; it does not prove the inferred role or meaning is correct.
- For a plain named transcript with no explicit roles, the first speaker may be treated as the client. Later unknown speakers are excluded. Users should label roles when the first-speaker assumption is not safe.
- Email support recognises common header/quote/signature conventions and decodes common text MIME bodies. It is not a full RFC-compliant mail client; nested multipart trees, unusual encodings, inline attachments, and every provider-specific signature style are not guaranteed.
- `.eml` files are transformed to readable text before analysis. Citation offsets refer to that displayed text—not raw MIME bytes or the original file's byte positions.
- Acceptance criteria are labelled draft checks unless a verified client acceptance statement is available. The pack is not a contract, legal advice, or client approval.
- The current 131-test Node run and 29-check engine proof do not substitute for browser testing of drag/drop, MIME file selection, responsive styling, or every keyboard/screen-reader interaction.

## Possible future work (not part of this delivery)

1. Browser integrations for Gmail, WhatsApp Web, and Slack, keeping analysis local.
2. More locale packs (for example Hindi and Telugu beyond the current Hinglish/code-switch lexicon), expanded with offset-verified tests.
3. Deeper standards-compliant MIME parsing and broader real-world message-format fixtures.
4. Browser end-to-end and accessibility testing focused on file import, the Power Suite tabs, and change-request flows.
