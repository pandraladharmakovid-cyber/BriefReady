# ROUND3_ROADMAP.md — The 3 Modules Reserved for Round 3 (The Finish)

> **Not built in Round 2.** Round 2 builds all 40 planned features only.
> These 3 modules are the planned Round-3 additions, chosen to map onto the
> Round 3 judging criteria (Completeness 25 · Three improvements delivered 20 ·
> Reliability 20 · Usability & real-world fit 20 · Documentation & roadmap 15).

---

## Module 1 — Contradiction & Conflict Detection

**From:** Round 1 plan, Section 12 (future scope) — "Contradiction detection
(for example two different deadlines in one request)."

**What it does:** After extraction, compare all confirmed points against each
other and flag conflicts: two different deadlines, a budget that contradicts the
scope, "simple" paired with "same as Amazon", content owner stated twice with
different people, etc. Conflicts appear as a distinct panel with both quotes
cited, and unresolved conflicts force the related brief fields to
**To be confirmed** (the guardrail extends — a contradiction is not a fact).

**Why Round 3:** extends the no-guessing core (originality), needs the
extractors to be solid first (reliability), and it is a "completeness" feature.

**Files added in Round 3 (not in the Round-2 scaffold):**
- `js/engine/contradictions.js` — pairwise comparison rules over extracted points
- `js/ui/conflictsPanel.js` — conflict cards with dual citations
- `tests/contradictions.test.js` — sample pairs with known conflicts
- touches: `js/engine/pipeline.js` (new stage 5.5), `js/data/lexicons.js` (conflict patterns)

---

## Module 2 — Project-Type Brief Templates

**From:** Round 1 plan, Section 12 — "Reusable brief templates by project
type (website, app, branding, content)."

**What it does:** Before or after pasting, the user picks a project type
(Website / App / Branding / Content). The template seeds the
missing-decision rubric and checklist with type-specific items (e.g. website →
pages, responsive breakpoints, CMS choice; branding → brand voice, logo
formats, usage rights; content → word counts, SEO keywords, approval rounds)
and type-specific question priorities. Seeded template items are always marked
**To be confirmed** until the request actually states them — templates add
*questions*, never facts.

**Why Round 3:** directly boosts usability & real-world fit and completeness;
low risk because it only extends static data + one picker UI.

**Files added in Round 3 (not in the Round-2 scaffold):**
- `js/data/templates.js` — 4 project-type templates (rubric + checklist seeds)
- `js/ui/templatePicker.js` — type selector + preview
- touches: `js/data/coreDecisions.js`, `js/ui/missingChecklist.js`, `tests/extractors.test.js`

---

## Module 3 — Client-Thread Question Tracker

**From:** Round 1 plan, Section 12 — "Handling several messages from one
client in a thread and tracking which questions were answered."

**What it does:** Instead of one paste only, the user can add a second and third
message from the same client. The engine merges the thread: points confirmed by
a later message upgrade from Unclear → Confirmed (with the new quote cited),
and every generated client question gets a status **Open / Answered**, where the
answer text is cited back to the thread. Export includes an "answered questions"
section so the freelancer can show what the client did and did not confirm.

**Why Round 3:** completes the product story (reliability under normal use +
real-world fit), builds on the already-stable engine, and it is the feature
freelancers in interviews say they actually need.

**Files added in Round 3 (not in the Round-2 scaffold):**
- `js/engine/thread.js` — merge multi-message threads, upgrade statuses
- `js/ui/threadPanel.js` — message list + Open/Answered toggles
- touches: `js/state.js` (thread history), `js/utils/storage.js` (opt-in thread save),
  `js/ui/copyExport.js` (answered-questions section), `tests/thread.test.js`

---

## Alternates considered (parked, not committed)

- Optional clearly-labelled **AI-assisted question mode** — must still pass the
  verify + guardrail stages; needs API-key/privacy disclosure, higher risk solo.
- **Export to Word/PDF** — print stylesheet (F36) covers most of this.
- **Browser extension** for email/chat — post-event.

## Round 3 also includes (polish from the plan)

Accessibility + mobile audit, bug fixes from testing, documentation and
roadmap, privacy/security/a11y explanation, reliability evidence — these are
submission requirements, not new code modules.
