# ROUND3_ROADMAP.md — Delivered Round-3 & S-Tier Modules + Post-Event Roadmap

Team Solo Sprint · Pandrala Dharma Kovidh

---

## 1. Delivered Round-3 & S-Tier Modules (Built & Tested in Repository)

All three modules reserved in our Round 1 Plan (Section 12) **plus** three S-Tier judge-verifiable modules have been fully implemented, integrated without cluttering the 3-step core workflow, and covered by automated tests (`100/100` passing):

| # | Module | Status | Implementation & Honesty Design |
|---|---|---|---|
| **1** | **Contradiction & Conflict Radar** *(Round 1 Sec. 12)* | ✅ **Delivered** | `js/engine/contradictions.js` + `js/ui/conflictsPanel.js`: Detects conflicting deadlines (`15 March` + `next week`), double deadlines without milestone qualifiers, direct platform negations (`WordPress` + `no WordPress`), scope-vs-budget tension, and `"simple ... like Amazon"`. Cites **both** verified quotes and forces contradicted brief fields to `To be confirmed`. |
| **2** | **Project-Type Brief Templates** *(Round 1 Sec. 12)* | ✅ **Delivered** | `js/data/templates.js` + `js/ui/templatePicker.js`: Selector for *General · Website · Web/Mobile App · Branding · Content*. Adds domain-specific rubric decisions and questions while **never** inventing confirmed facts. |
| **3** | **Client Reply Integrator & Thread Tracker** *(Round 1 Sec. 12)* | ✅ **Delivered** | `js/engine/replyIntegrator.js` + `js/ui/powerSuite.js`: Merges follow-up client answers into the active brief, upgrading `Missing`/`Unclear` decisions to `Confirmed` with verified reply quotes, marking questions `✓ Answered`, preserving user edits, climbing the Clarity Score, and supporting full `↩ Undo`. |
| **4** | **Scope-Creep & Follow-Up Delta Detector** *(S-Tier)* | ✅ **Delivered** | `js/engine/scopeCreep.js` + `js/ui/powerSuite.js`: Diffs any later client message against the agreed brief, quoting **New Unagreed Asks** and **Timeline/Budget Shifts**, and generates a polite scope-boundary reply in Chat or Email tone. |
| **5** | **Live Proof & In-Browser Benchmark Suite** *(S-Tier)* | ✅ **Delivered** | `js/engine/proof.js` + `js/ui/powerSuite.js`: One-click live mathematical verification of every active substring quote & guardrail rule + 25-check benchmark runner across all 15 sample fixtures right in the browser. |
| **6** | **Zero-Server Shareable Brief Link (`#brief=...`)** *(S-Tier)* | ✅ **Delivered** | `js/utils/shareHash.js` + `js/ui/powerSuite.js`: Compresses the brief into the URL `#hash` fragment (`CompressionStream('deflate-raw')`) for read-only client/team sharing with zero server and zero HTTP data leakage. |

---

## 2. Realistic Post-Event Future Roadmap

To keep the current product fast, deterministic, dependency-free, and 100% browser-private, the following extensions are intentionally scoped for post-hackathon releases based on real freelancer demand:

1. **Browser Extension for Gmail, WhatsApp Web & Slack (`v1.1`)**
   - Right-click any client message inside webmail or chat → opens BriefReady's local parser in a side panel using the exact same zero-network engine.
2. **Regional & Code-Switched Language Packs (`v1.2`)**
   - Optional Hinglish, Hindi, Telugu, and Spanish lexicon packs (`kal tak`, `jaldi`, `thoda simple`, `budget kam hai`) mapped onto the same offset-verified pipeline without weakening English precision.
3. **Custom Studio Vague-Term & Rubric Playbooks (`v1.3`)**
   - Allow small agencies to add custom studio red-flag phrases and custom mandatory rubric questions (stored locally in opt-in browser storage or exported as `.json`).
4. **Optional Guardrail-Wrapped Local WebGPU / BYO-Key Assistant (`v2.0`)**
   - Clearly labelled opt-in mode using a local browser model (WebGPU) to phrase custom follow-up questions for unusual industries — while still passing **100% of extracted claims through `verify.js` and `guardrail.js`** so AI can suggest *questions* but can **never** inject unverified facts into the brief.
