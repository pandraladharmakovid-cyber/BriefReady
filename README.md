<div align="center">

<img width="100%" alt="BriefReady — animated waving banner" src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:0F766E,55:2456B8,100:6038B8&amp;height=200&amp;section=header&amp;text=BriefReady&amp;fontSize=70&amp;fontColor=FFFFFF&amp;fontAlignY=36&amp;desc=Know%20what%20the%20client%20actually%20said&amp;descAlignY=60&amp;descSize=18&amp;animation=fadeIn" />

<a href="#architecture"><img width="100%" alt="Animated BriefReady banner: a chat becomes a cited draft brief" src="assets/hero-motion.svg" /></a>

<br/><br/>

<img width="880" alt="Animated typewriter: Paste a client conversation. Trace every claim to its source. Keep optional work out of scope. Send the questions that matter." src="assets/typing-motion.svg" />

<br/><br/>

<img alt="turn a messy conversation into a brief you can check" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=20&amp;duration=2200&amp;pause=1200&amp;color=2DD4BF&amp;center=true&amp;vCenter=true&amp;width=860&amp;height=46&amp;lines=Messy+conversation+in.+Checkable+brief+out.;Every+confirmed+claim+carries+an+exact+quote.;No+backend.+No+AI+service.+No+account." />

<br/>

<a href="https://briefready-kappa.vercel.app/"><img alt="Open BriefReady" src="https://img.shields.io/badge/OPEN_BRIEFREADY-0F766E?style=for-the-badge&amp;logo=vercel&amp;logoColor=white" /></a>
<a href="docs/BriefReady_Round3.pdf"><img alt="Product PDF" src="https://img.shields.io/badge/PRODUCT_PDF-354EB1?style=for-the-badge&amp;logo=readme&amp;logoColor=white" /></a>
<a href="#run-locally"><img alt="Run locally" src="https://img.shields.io/badge/RUN_LOCALLY-5937A4?style=for-the-badge&amp;logo=gnubash&amp;logoColor=white" /></a>

<br/><br/>

<img alt="Node tests 165 of 165 passing" src="https://img.shields.io/badge/node_tests-165%20%2F%20165-34d399?style=flat-square&amp;labelColor=0b1b2e" />
<img alt="Live Proof 29 of 29 checks" src="https://img.shields.io/badge/live_proof-29%20%2F%2029-60a5fa?style=flat-square&amp;labelColor=0b1b2e" />
<img alt="51 ES modules" src="https://img.shields.io/badge/ES_modules-51-2dd4bf?style=flat-square&amp;labelColor=0b1b2e" />
<img alt="66 vague terms" src="https://img.shields.io/badge/vague_terms-66-fbbf24?style=flat-square&amp;labelColor=0b1b2e" />
<img alt="Zero npm dependencies" src="https://img.shields.io/badge/npm_deps-0-a78bfa?style=flat-square&amp;labelColor=0b1b2e" />
<img alt="MIT license" src="https://img.shields.io/badge/license-MIT-22d3ee?style=flat-square&amp;labelColor=0b1b2e" />

<br/><br/>

<a href="https://github.com/pandraladharmakovid-cyber/BriefReady/actions/workflows/ci.yml"><img alt="Tests workflow status" src="https://img.shields.io/github/actions/workflow/status/pandraladharmakovid-cyber/BriefReady/ci.yml?branch=main&amp;style=flat-square&amp;label=tests&amp;labelColor=0b1b2e&amp;color=34d399" /></a>
<a href="https://github.com/pandraladharmakovid-cyber/BriefReady/actions/workflows/deploy-pages.yml"><img alt="Deploy Pages workflow status" src="https://img.shields.io/github/actions/workflow/status/pandraladharmakovid-cyber/BriefReady/deploy-pages.yml?branch=main&amp;style=flat-square&amp;label=deploy-pages&amp;labelColor=0b1b2e&amp;color=60a5fa" /></a>
<a href="https://github.com/pandraladharmakovid-cyber/BriefReady/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/pandraladharmakovid-cyber/BriefReady?style=flat-square&amp;label=last%20commit&amp;labelColor=0b1b2e&amp;color=a78bfa" /></a>
<a href="https://github.com/pandraladharmakovid-cyber/BriefReady"><img alt="Repository size" src="https://img.shields.io/github/repo-size/pandraladharmakovid-cyber/BriefReady?style=flat-square&amp;label=repo%20size&amp;labelColor=0b1b2e&amp;color=22d3ee" /></a>

<br/><br/>

**Browser-only analysis** &nbsp;·&nbsp; **No account** &nbsp;·&nbsp; **No API key** &nbsp;·&nbsp; **MIT licensed**

<br/>

[Try the demo](#try-the-demo) &nbsp;·&nbsp; [Round 3 delivery](#round-3-delivery) &nbsp;·&nbsp; [Signal board](#signal-board) &nbsp;·&nbsp; [Capabilities](#capabilities) &nbsp;·&nbsp; [Architecture](#architecture) &nbsp;·&nbsp; [Run locally](#run-locally) &nbsp;·&nbsp; [Tests](#tests) &nbsp;·&nbsp; [Privacy](#privacy--safety)

</div>

<br/>

<img width="100%" alt="Animated pipeline strip: intake, extract, verify, review, export" src="assets/section-banner.svg" />

---

<img width="100%" alt="Section 01 — Try the demo" src="assets/sec-try.svg" />

## Try the demo

> **`INTAKE`** → **`EXTRACT`** → **`VERIFY`** → **`REVIEW`** → **`EXPORT`** &nbsp; — five deterministic stages, one browser tab.

Open [BriefReady](https://briefready-kappa.vercel.app/), paste this conversation and press **Ctrl + Enter** (or **⌘ + Enter** on macOS).

```text
Rahul (client): Must have: a logo and a brochure.
Nice to have: a shop.
Priya (freelancer): I can do 5 pages for 60k.
```

<a href="#architecture"><img width="100%" alt="Animated demo walkthrough: source text becomes a cited draft brief and a follow-up becomes a proposed change order" src="assets/workflow-motion.svg" /></a>

<div align="center">
<img width="680" alt="Review results typed out live" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=19&amp;duration=1500&amp;pause=1100&amp;color=537AD7&amp;center=true&amp;vCenter=true&amp;width=680&amp;height=48&amp;lines=CONFIRMED+++%2F+++Logo+and+brochure;UNCLEAR+++%2F+++Should+we+include+the+shop%3F;EXCLUDED+++%2F+++The+freelancer%27s+offer" />
</div>

| What the reviewer sees | Why it matters |
|---|---|
| 🟢 **Confirmed** · a logo and a brochure | Both appear in the deliverables checklist. Click either quote to locate the original wording. |
| 🟡 **Unclear** · a shop | The client called it optional. Ask whether it belongs in this version before pricing it. |
| ⚪ **To be confirmed** · budget and page count | The freelancer offered five pages for 60k. Rahul has yet to agree to those terms. |
| 🔴 **Excluded** · Priya's offer | A freelancer turn is never promoted into client scope — even when it contains numbers. |

> [!TIP]
> Open **Client agenda & handoff** to preview the questions. Then try **Scope-Creep Detector** with `Nice to have: a shop`. Compare it with `We need a shop.` Only the second message proposes a definite addition.

<details>
<summary><strong>⌨️ Keyboard map & quick actions</strong></summary>

| Action | Shortcut or control |
|---|---|
| Analyse the pasted request | `Ctrl + Enter` / `⌘ + Enter` |
| Pick a sample | Any chip in the **Sample** bar (7 presets, incl. WhatsApp / Hinglish) |
| Change the rubric lens | **Project lens**: General, Website, Web / Mobile App, Branding & Identity, Content & Copy |
| Drop a file | `.txt`, `.md` or `.eml` onto the intake dropzone (up to 2 MiB) |
| Run engine proof | Header button **🔬 Live Proof & Tests** |
| Share a read-only brief | **🔗 Share link** — compressed into `#brief=z1.…` |
| Undo the last change | **↩ Undo** — up to 10 steps |

</details>

---

<img width="100%" alt="Section 02 — Round 3 delivery" src="assets/sec-round3.svg" />

## Round 3 delivery

| Commitment | What shipped | Check the implementation |
|---|---|---|
| **01 · Thread and file intake** | Paste WhatsApp, Slack or email conversations. Choose or drop `.txt`, `.md` and `.eml` files. Separate named speakers and filter recognised headers, signatures, quoted replies and attachments. | [Intake](js/engine/intake.js) · [Tests](tests/round3.test.js) |
| **02 · Milestones and change orders** | Build Discovery, Review and Handover phases with acceptance checks, explicit exclusions and unresolved terms. Compare follow-ups for additions, removals and shifts. Generate a proposed addendum. | [Milestones](js/engine/milestones.js) · [Scope comparison](js/engine/scopeCreep.js) |
| **03 · Hinglish and Studio Playbooks** | Review mixed-language phrasing such as `kal tak`, `thoda modern` and `1.5 lakh`. Import and export a local JSON Playbook with custom red flags and mandatory questions. | [Lexicon](js/data/lexicons.js) · [Playbooks](js/data/playbooks.js) |

<details open>
<summary><strong>🎞️ Explore the complete freelancer workflow — six moves end to end</strong></summary>

| # | Move | What you do | What the app proves |
|---|---|---|---|
| **1** | **Choose a project lens** | Select General, Website, Web / Mobile App, Branding & Identity or Content & Copy. | Template checks start as `Missing` or `Unclear`; they add questions, never facts. |
| **2** | **Check the evidence** | Filter review points, inspect vague wording and compare conflicting quotes. | Clarity measures how many rubric decisions are confirmed. |
| **3** | **Edit the draft** | Reclassify points, edit sections, tick off deliverables and undo up to ten changes. | Author edits carry their own labels: `✎ Edited by you`, `✎ Confirmed by you`. |
| **4** | **Ask the client** | The agenda puts mandatory prompts first and fills up to three places by priority. | Every mandatory prompt stays visible, even when there are more than three. |
| **5** | **Integrate a reply** | Trace answers to the new message and review the updated checklist. | Repeating the same reply leaves the thread unchanged. |
| **6** | **Hand over the work** | Copy chat or email wording, download Markdown or text, print to PDF or preview a read-only link. | Contact masking is on by default for the handoff preview only. |

</details>

[Complete feature inventory](FEATURES.md) &nbsp;·&nbsp; [Judge guide](docs/SUBMISSION_REPORT.md) &nbsp;·&nbsp; [Roadmap](docs/ROUND3_ROADMAP.md)

---

<img width="100%" alt="Section 03 — Signal board" src="assets/sec-signal.svg" />

## Signal board

<div align="center">
<img width="100%" alt="Animated repository dashboard: 51 modules, 165 of 165 tests, 29 of 29 live proof checks, 66 vague terms, 0 network calls, 13 test files, 15 benchmark fixtures, and the 8-decision clarity rubric" src="assets/dashboard-motion.svg" />
</div>

| Signal | Snapshot at the Round 3 review | Where it lives |
|---|---|---|
| Node regression suite | **165 passed · 0 failed** across 13 test files | [`tests/`](tests/) · `npm test` |
| Live Proof engine | **29 / 29** self-test checks across 15 benchmark fixtures | [proof.js](js/engine/proof.js) · [benchmarkFixtures.js](js/data/benchmarkFixtures.js) |
| Shipped code | **51 ES modules**, 7,826 lines — zero npm dependencies | [`js/`](js/) · [package.json](package.json) |
| Vague-term dictionary | **66 curated terms**, each with a risk reason, a clarifying question and a priority | [vagueTerms.js](js/data/vagueTerms.js) |
| Clarity rubric | **8 core decisions**, heuristic formula shown on screen | [coreDecisions.js](js/data/coreDecisions.js) · [clarityScore.js](js/ui/clarityScore.js) |
| Project lenses | **5 templates** — General, Website, App, Branding, Content | [templates.js](js/data/templates.js) |
| Intake formats | Plain text, chat transcript, email text, `.txt`, `.md`, `.eml` | [intake.js](js/engine/intake.js) |
| Privacy guarantee | **0 network calls** — enforced by `tests/privacy.test.js` on every run | [PRIVACY.md](docs/PRIVACY.md) |
| Accessibility | **17 / 17** contrast token pairs ≥ 4.5 : 1 | [A11Y.md](docs/A11Y.md) |
| Limits | 2 MiB intake file · 30,000 decoded characters · 10-step undo · 32,000-char share token | [TESTING.md](docs/TESTING.md) |

> [!NOTE]
> Every number on the animated dashboard is a static snapshot taken from this repository at the Round 3 review — it is an illustration, not a live feed.

---

<img width="100%" alt="Section 04 — Capabilities" src="assets/sec-capabilities.svg" />

## Capabilities

<div align="center">
<img width="100%" alt="Animated capability board: citations, vague-term flags, guardrail, contradiction radar, scope-creep detector, milestones, Hinglish lexicon and share links" src="assets/features-motion.svg" />
</div>

| Module | What it does | Primary files |
|---|---|---|
| **Exact-quote citations** | A citation stores `[start, end)`; verification checks that the text at those positions matches exactly. Click any quote to locate it in the source. | [verify.js](js/engine/verify.js) · [originalView.js](js/ui/originalView.js) |
| **Vague-term flags** | 66 terms (`asap`, `thoda modern`, `kal tak`, `budget kam hai`, …) each explain why they are risky and ask a clarifying question. | [vagueTerms.js](js/data/vagueTerms.js) |
| **No-assumption guardrail** | Confirmed-only brief fields. Unsupported or contradicted details stay `To be confirmed`. | [guardrail.js](js/engine/guardrail.js) |
| **Contradiction radar** | Competing dates, budgets, platform negations and `"simple … like Amazon"` are surfaced with dual clickable quotes. | [contradictions.js](js/engine/contradictions.js) |
| **Scope-creep detector** | Diffs a follow-up message against the brief: additions, removals (under **Removed**) and budget/deadline shifts. | [scopeCreep.js](js/engine/scopeCreep.js) |
| **Client reply integrator** | Merges replies with verified quotes, answers questions, climbs clarity, preserves user edits, rejects repeats. | [replyIntegrator.js](js/engine/replyIntegrator.js) |
| **Milestones & sign-off** | Discovery, Review and Handover drafts with presence/count checks and a proposed change-request addendum. | [milestones.js](js/engine/milestones.js) |
| **Hinglish lexicon** | Hindi-English code-switch terms, Indian currency formats and content-handoff responsibilities. | [lexicons.js](js/data/lexicons.js) |
| **Studio Playbooks** | Import/export a versioned JSON file of custom red flags and mandatory questions — validated locally. | [playbooks.js](js/data/playbooks.js) |
| **Zero-server share link** | Compresses the draft into `#brief=z1.…` with bounded decompression (32,000-char token, 256 KiB output). | [shareHash.js](js/utils/shareHash.js) |

<div align="center">
<img width="100%" alt="Animated status badges: Confirmed, Unclear, Missing, To be confirmed, Edited by you, Client reply, Contradiction, plus the clarity formula" src="assets/badges-motion.svg" />
<img width="100%" alt="Animated engine rail: intake, extract, verify, review, export, questions, with verify.js, guardrail.js, contradictions.js and state.js" src="assets/arch-ring.svg" />
</div>

---

## Architecture

<div align="center">
<img width="660" alt="Local processing pipeline" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;size=18&amp;duration=3300&amp;pause=2200&amp;color=148D88&amp;center=true&amp;vCenter=true&amp;width=660&amp;height=45&amp;lines=Intake++%E2%86%92++Extract++%E2%86%92++Verify++%E2%86%92++Review++%E2%86%92++Export" />
</div>

BriefReady runs deterministic JavaScript rules in the browser. A static host serves the application files. Analysis needs no backend, database or AI service.

```mermaid
flowchart TD
    A["Pasted thread or local file"] --> B["Decode and identify client turns"]
    B --> C["Extract requirements and flag uncertainty"]
    C --> D{"Exact quote verified?"}
    D -->|Yes| E["Check optional wording and conflicts"]
    D -->|No| F["Keep open for clarification"]
    E -->|Unsettled| F
    E -->|Supported| G["Draft brief and checklist"]
    F --> H["Client questions"]
    H --> I["Client reply"]
    I --> B
    G --> J["Human review and export"]
```

A citation stores the start and end positions of a quote. [Verification](js/engine/verify.js) checks that the text at those positions matches exactly. For email, positions refer to the readable decoded message. [Guardrails](js/engine/guardrail.js) keep unsupported claims out of the confirmed draft.

[Pipeline](js/engine/pipeline.js) · [Classification](js/engine/classify.js) · [State and undo](js/state.js) · [Architecture notes](docs/ROUND2_ARCHITECTURE.md)

---

<img width="100%" alt="Section 05 — Run locally" src="assets/sec-quickstart.svg" />

## Run locally

Use **Git**, **Python 3** and a modern browser. **Node.js 22** is recommended for the automated tests. No package installation is needed for the app or core tests.

```bash
git clone https://github.com/pandraladharmakovid-cyber/BriefReady.git
cd BriefReady
python3 -m http.server 8080 --bind 127.0.0.1
```

On Windows, replace the last command with `py -m http.server 8080 --bind 127.0.0.1`. Open [127.0.0.1:8080](http://127.0.0.1:8080/) and choose a sample. Press **Ctrl + C** in the terminal to stop the server.

<details>
<summary><strong>Prefer Node.js for local hosting?</strong></summary>

Run `npm start` from the project directory and open [localhost:8080](http://localhost:8080/). This optional command uses `npx` and may download the development server on first use.

</details>

<details>
<summary><strong>Static hosting in one line — no server logic at all</strong></summary>

BriefReady is plain static files: `index.html`, `css/`, `js/`. Any static host works (GitHub Pages, Vercel, an S3 bucket, a USB stick behind `python -m http.server`). There is nothing to build and nothing to configure — analysis runs in the browser, so the host only serves files.

- **Entry file:** [`index.html`](index.html)
- **Deploy workflow:** [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)
- **Vercel config:** [`vercel.json`](vercel.json)

</details>

---

<img width="100%" alt="Section 06 — Verification" src="assets/sec-tests.svg" />

## Tests

Run the suite from the repository root in a second terminal.

```bash
npm test
```

<div align="center">
<img width="100%" alt="Animated terminal: npm test prints 165 passed, 0 failed, plus privacy scan, 17/17 contrast pairs and 29/29 live proof checks" src="assets/terminal-motion.svg" />
</div>

| Check | Result at the Round 3 review | Reproduce |
|---|---|---|
| Node regression suite | **165 passed · 0 failed** | [Test files](tests/) |
| Live Proof | **29/29 passed** | Open the app and select **Live Proof & Tests** |
| Browser journeys | Separate optional Playwright suite | [Setup and coverage](docs/TESTING.md) · [Test script](tests/browser_smoke.py) |

<details>
<summary><strong>🧪 Coverage map — 13 test files at a glance</strong></summary>

| Test file | Checks | Cases |
|---|---|---|
| [`a11y.test.js`](tests/a11y.test.js) | WCAG 2.1 AA contrast pairs, semantic landmarks, reduced-motion marker, DOM-ID wiring | 10 |
| [`citations.test.js`](tests/citations.test.js) | Exact substring citations and verified confirmed points | 30 |
| [`contradictionsAndTemplates.test.js`](tests/contradictionsAndTemplates.test.js) | Budget/date/platform/responsibility conflicts, templates, role-labelled Hinglish | 21 |
| [`extractors.test.js`](tests/extractors.test.js) | Deliverables, constraints, dates, responsibilities, questions, determinism | 11 |
| [`guardrail.test.js`](tests/guardrail.test.js) | Confirmed-only brief sources, `To be confirmed` placeholders, no vague terms in confirmed fields | 17 |
| [`handoff.test.js`](tests/handoff.test.js) | Priorities, masking, duplicates, restoration, storage and compressed limits | 23 |
| [`privacy.test.js`](tests/privacy.test.js) | Static privacy scan: no network APIs, no external URLs, no eval, storage only in opt-in module | 2 |
| [`reclassify.test.js`](tests/reclassify.test.js) | User promotions/edits stay distinct from client facts; rebuild and undo | 7 |
| [`reviewFixes.test.js`](tests/reviewFixes.test.js) | Exclusions, role resolution, false-heading guards, nested multipart `.eml`, Hinglish | 11 |
| [`round3.test.js`](tests/round3.test.js) | Intake, milestones, Studio Playbook validation, quote offsets, change orders | 16 |
| [`sTierModules.test.js`](tests/sTierModules.test.js) | Scope-Creep, reply integration, live proof verifier, share-hash round trips | 8 |
| [`tones.test.js`](tests/tones.test.js) | Chat vs formal email question rendering | 4 |
| [`vagueTerms.test.js`](tests/vagueTerms.test.js) | Exact offsets, word boundaries, overlap handling, dictionary completeness | 5 |

</details>

The Node suite also exercises Live Proof, so the counts overlap. Try the **Contradictions** sample to inspect competing quotes or **WhatsApp / Hinglish** to see speaker filtering.

---

<img width="100%" alt="Section 07 — Privacy &amp; safety" src="assets/sec-privacy.svg" />

## Privacy & safety

> [!IMPORTANT]
> **Anyone with a share link can read its contents.** The URL fragment contains a compressed, editable snapshot. Use a reviewed text export for confidential work.

| Pillar | Guarantee |
|---|---|
| **Runtime** | Deterministic JavaScript rules in the browser. No backend, no database, no AI service. |
| **Storage** | Auto-save starts off. Enabling it stores the analysed draft and edits in this browser without encryption. Switching it off removes the saved copy. Close the tab to clear in-memory undo history. |
| **Masking** | Common phone numbers and emails are masked in the handoff preview and its copy/download actions only. Review names, sensitive values and unusual number formats. Standard exports and share links remain unmasked. |
| **Parsing** | Explicit speaker labels work best. Unusual email formats, ambiguous names and mixed-language phrasing can be misread. A verified quote establishes the wording. The reviewer still decides what the client meant. |
| **Limits** | Intake files can be up to 2 MiB. Split requests, replies and follow-ups longer than 30,000 decoded characters. Export long briefs as text if they exceed link limits. |
| **Drafts** | Export before changing lenses or Playbooks, which can rebuild a draft. Confirm dates, quality thresholds, fees and approval terms with the client before sign-off. |
| **Enforcement** | [`tests/privacy.test.js`](tests/privacy.test.js) fails the build if `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `eval`, `new Function` or any external `http(s)` URL appears in shipped code. |

[Privacy details](docs/PRIVACY.md) &nbsp;·&nbsp; [Accessibility](docs/A11Y.md) &nbsp;·&nbsp; [Architecture notes](docs/ROUND2_ARCHITECTURE.md) &nbsp;·&nbsp; [Testing guide](docs/TESTING.md)

---

<img width="100%" alt="Section 08 — Open source" src="assets/sec-open.svg" />

## Open source

<div align="center">

[![MIT License](https://img.shields.io/badge/LICENSE-MIT-2dd4bf?style=for-the-badge&labelColor=0b1b2e)](LICENSE)
[![Zero dependencies](https://img.shields.io/badge/NPM_DEPS-0-a78bfa?style=for-the-badge&labelColor=0b1b2e)](package.json)
[![Single contributor](https://img.shields.io/badge/TEAM-SOLO_SPRINT-60a5fa?style=for-the-badge&labelColor=0b1b2e)](docs/SUBMISSION_REPORT.md)

**BriefReady · Solo Sprint**<br/>
Pandrala Dharma Kovidh

[Open the app](https://briefready-kappa.vercel.app/) &nbsp;·&nbsp; [Read the product report](docs/BriefReady_Round3.pdf) &nbsp;·&nbsp; [Back to top](#briefready)

<img width="100%" alt="Animated typing: built in the browser, cited by exact quote, shipped without a server" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=18&amp;duration=2400&amp;pause=1000&amp;color=A78BFA&amp;center=true&amp;vCenter=true&amp;width=860&amp;height=44&amp;lines=Built+in+the+browser.+Cited+by+exact+quote.;Shipped+without+a+server.+Tested+with+165+checks." />

<img width="100%" alt="Animated waving footer banner" src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:0F766E,55:2456B8,100:6038B8&amp;height=110&amp;section=footer&amp;animation=fadeIn" />

</div>
