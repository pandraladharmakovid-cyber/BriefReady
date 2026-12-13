<div align="center">

<img width="100%" alt="BriefReady" src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:0F766E,55:2456B8,100:6038B8&amp;height=190&amp;section=header&amp;text=BriefReady&amp;fontSize=64&amp;fontColor=FFFFFF&amp;fontAlignY=40&amp;animation=fadeIn" />

# Know what the client actually said

**Turn a messy conversation into a project brief you can check, edit and send.**

<img width="660" alt="Paste a thread. Check the evidence. Agree on scope." src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=22&amp;duration=2300&amp;pause=1400&amp;color=148D88&amp;center=true&amp;vCenter=true&amp;width=660&amp;height=52&amp;lines=Paste+a+client+conversation.;Trace+each+claim+to+its+source.;Keep+optional+work+out+of+scope.;Send+the+questions+that+matter." />

[![Open BriefReady](https://img.shields.io/badge/OPEN_BRIEFREADY-0F766E?style=for-the-badge&logo=vercel&logoColor=white)](https://briefready-kappa.vercel.app/)
[![Product PDF](https://img.shields.io/badge/PRODUCT_PDF-354EB1?style=for-the-badge&logo=readme&logoColor=white)](docs/BriefReady_Round3.pdf)
[![Run locally](https://img.shields.io/badge/RUN_LOCALLY-5937A4?style=for-the-badge&logo=gnubash&logoColor=white)](#run-locally)

**Browser-only analysis** &nbsp; · &nbsp; **No account** &nbsp; · &nbsp; **No API key** &nbsp; · &nbsp; **MIT**

[Try the demo](#try-the-demo) · [Round 3](#round-3) · [Architecture](#architecture) · [Tests](#tests) · [Privacy](#privacy)

</div>

## Try the demo

Open [BriefReady](https://briefready-kappa.vercel.app/), paste this conversation and press **Ctrl + Enter** or **⌘ + Enter**.

```text
Rahul (client): Must have: a logo and a brochure.
Nice to have: a shop.
Priya (freelancer): I can do 5 pages for 60k.
```

<div align="center">
<img width="660" alt="Review results for the example conversation" src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=600&amp;size=19&amp;duration=1500&amp;pause=1100&amp;color=537AD7&amp;center=true&amp;vCenter=true&amp;width=660&amp;height=48&amp;lines=CONFIRMED+++%2F+++Logo+and+brochure;UNCLEAR+++%2F+++Should+we+include+the+shop%3F;EXCLUDED+++%2F+++The+freelancer%27s+offer" />
</div>

| What the reviewer sees | Why it matters |
|---|---|
| 🟢 **Confirmed** · a logo and a brochure | Both appear in the deliverables checklist. Click either quote to locate the original wording. |
| 🟡 **Unclear** · a shop | The client called it optional. Ask whether it belongs in this version before pricing it. |
| ⚪ **To be confirmed** · budget and page count | The freelancer offered five pages for 60k. Rahul has yet to agree to those terms. |

> [!TIP]
> Open **Client agenda & handoff** to preview the questions. Then try **Scope-Creep Detector** with `Nice to have: a shop`. Compare it with `We need a shop.` Only the second message proposes a definite addition.

## Round 3

| Commitment | What shipped | Check the implementation |
|---|---|---|
| **01 · Thread and file intake** | Paste WhatsApp, Slack or email conversations. Choose or drop `.txt`, `.md` and `.eml` files. Separate named speakers and filter recognised headers, signatures, quoted replies and attachments. | [Intake](js/engine/intake.js) · [Tests](tests/round3.test.js) |
| **02 · Milestones and change orders** | Build Discovery, Review and Handover phases with acceptance checks, explicit exclusions and unresolved terms. Compare follow-ups for additions, removals and shifts. Generate a proposed addendum. | [Milestones](js/engine/milestones.js) · [Scope comparison](js/engine/scopeCreep.js) |
| **03 · Hinglish and Studio Playbooks** | Review mixed-language phrasing such as `kal tak`, `thoda modern` and `1.5 lakh`. Import and export a local JSON Playbook with custom red flags and mandatory questions. | [Lexicon](js/data/lexicons.js) · [Playbooks](js/data/playbooks.js) |

<details>
<summary><strong>Explore the complete freelancer workflow</strong></summary>

1. **Choose a project lens.** Select General, Website, Web / Mobile App, Branding or Content for relevant questions.
2. **Check the evidence.** Filter review points, inspect vague wording and compare conflicting quotes. Clarity measures how many rubric decisions are confirmed.
3. **Edit the draft.** Reclassify points, edit sections, tick off deliverables and undo up to ten changes. Author edits carry their own labels.
4. **Ask the client.** The agenda puts mandatory prompts first and fills up to three places by priority. Every mandatory prompt stays visible, even when there are more than three.
5. **Integrate a reply.** Trace answers to the new message and review the updated checklist. Repeating the same reply leaves the thread unchanged.
6. **Hand over the work.** Copy chat or email wording, download Markdown or text, print to PDF or preview a read-only link.

[Complete feature inventory](FEATURES.md) · [Judge guide](docs/SUBMISSION_REPORT.md) · [Roadmap](docs/ROUND3_ROADMAP.md)

</details>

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

## Tests

Run the suite from the repository root in a second terminal.

```bash
npm test
```

| Check | Result at the Round 3 review | Reproduce |
|---|---|---|
| Node regression suite | **165 passed · 0 failed** | [Test files](tests/) |
| Live Proof | **29/29 passed** | Open the app and select **Live Proof & Tests** |
| Browser journeys | Separate optional Playwright suite | [Setup and coverage](docs/TESTING.md) · [Test script](tests/browser_smoke.py) |

The Node suite also exercises Live Proof, so the counts overlap. Try the **Contradictions** sample to inspect competing quotes or **WhatsApp / Hinglish** to see speaker filtering.

## Privacy

> [!IMPORTANT]
> **Anyone with a share link can read its contents.** The URL fragment contains a compressed, editable snapshot. Use a reviewed text export for confidential work.

- **Storage** · Auto-save starts off. Enabling it stores the analysed draft and edits in this browser without encryption. Switching it off removes the saved copy. Close the tab to clear in-memory undo history.
- **Masking** · Common phone numbers and emails are masked in the handoff preview and its copy/download actions only. Review names, sensitive values and unusual number formats. Standard exports and share links remain unmasked.
- **Parsing** · Explicit speaker labels work best. Unusual email formats, ambiguous names and mixed-language phrasing can be misread. A verified quote establishes the wording. The reviewer still decides what the client meant.
- **Limits** · Intake files can be up to 2 MiB. Split requests, replies and follow-ups longer than 30,000 decoded characters. Export long briefs as text if they exceed link limits.
- **Drafts** · Export before changing lenses or Playbooks, which can rebuild a draft. Confirm dates, quality thresholds, fees and approval terms with the client before sign-off.

[Privacy details](docs/PRIVACY.md) · [Accessibility](docs/A11Y.md) · [MIT license](LICENSE)

---

<div align="center">

**BriefReady · Solo Sprint**<br>
Pandrala Dharma Kovidh

[Open the app](https://briefready-kappa.vercel.app/) &nbsp; · &nbsp; [Read the product report](docs/BriefReady_Round3.pdf) &nbsp; · &nbsp; [Back to top](#know-what-the-client-actually-said)

<img width="100%" alt="" src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:0F766E,55:2456B8,100:6038B8&amp;height=95&amp;section=footer&amp;animation=fadeIn" />

</div>
