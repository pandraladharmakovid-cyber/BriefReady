# Privacy, Security, Accessibility & Responsible-Design Explanation

Team Solo Sprint · Pandrala Dharma Kovidh

---

## 1. Privacy by Architecture (Zero Network, Zero Server)

Informal client requests frequently contain unreleased product ideas, pricing caps, client names, and internal deadlines. BriefReady protects this data structurally rather than through policy promises:

- **Browser-local Runtime:** Text segmentation, extraction, vague-term detection, contradiction checking, scope-creep diffing, client-reply integration, `.eml` decoding, and Studio Playbook processing run locally in the user's browser tab. The development server used to serve static files is separate from runtime analysis.
- **CI-Enforced Zero Network Guarantee:** `tests/privacy.test.js` scans every shipped JavaScript file and `index.html` on every test run and fails the build if any network primitive (`fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, `WebSocket`) or external `http://` / `https://` URL is introduced.
- **Strict Opt-In Local Storage (`F37`):** By default, BriefReady does not write draft data to browser storage. The user can explicitly enable *"Auto-save this draft on this device"*; `js/utils/storage.js` then stores the draft (including the active Playbook through the analysis state) in `localStorage`, with a one-click **"Clear saved data"** button. `tests/privacy.test.js` enforces that no other module in the codebase can access `localStorage`, `sessionStorage`, or `indexedDB`. File selection, MIME decoding, and Playbook import/export are local file operations.
- **Zero-Server Link Sharing (`#brief=...`):** When a user generates a shareable read-only brief link (`js/utils/shareHash.js`), the compressed payload is placed strictly inside the **URL fragment (`#...`)**. Per HTTP/browser standards (RFC 3986 Section 3.5), URL fragments are processed exclusively by the client browser and are **never transmitted to static hosting servers** in HTTP requests or server access logs.

---

## 2. Security Controls

- **XSS-Safe Plain-Text Handling:** Pasted client messages and decoded URL-hash payloads are treated strictly as untrusted plain text. DOM updates use safe `textContent` / `.value` assignments, and the inline highlight renderer (`js/ui/originalView.js`) escapes all 5 HTML special characters (`&`, `<`, `>`, `"`, `'`) via `escapeHtml()` before wrapping verified character slices in `<mark>`.
- **No Dynamic Code Execution:** `eval()` and `new Function()` are banned across the codebase and checked by `tests/privacy.test.js`.
- **Bounded & Validated URL Hash Decoding:** `js/utils/shareHash.js` enforces strict length caps (`<= 32 KB`), schema validation, array count caps, and field truncation before rendering any shared `#brief=...` link.
- **Zero Supply-Chain Surface:** `package.json` contains **zero third-party runtime or dev dependencies** (`0` packages in `node_modules`), eliminating dependency-confusion and transitive vulnerability risks.

---

## 3. Responsible Design & Human Oversight

1. **Evidence Gate and Uncertainty:**
   - BriefReady requires verified quote evidence for facts included in a generated brief and holds unresolved hard contradictions back as **`To be confirmed`**. This prevents unsupported facts from being added by the normal pipeline, but it does not make the heuristic parser immune to misreading speaker roles or meaning; the original must still be reviewed.
2. **Clear Provenance Between Client Words and User Edits:**
   - Output is explicitly labelled a **Draft**.
   - Items confirmed by the initial message, settled by a **Client Reply (`💬 Client reply #1`)**, or manually promoted/edited by the builder (**`✎ Confirmed by you` / `✎ Edited by you`**) carry distinct visual and text badges so human overrides can never be misrepresented as the client's original words.
   - Manual user edits on brief sections are **never overwritten** when reclassifying items or integrating later client replies, and **10-step Undo (`↩ Undo`)** lets the user reverse any action.
3. **No Autonomous Client Contact:**
   - BriefReady never sends emails or messages automatically. The human builder reviews, edits, chooses the tone (*Concise chat* vs *Formal email*), and copies/sends the questions themselves.
4. **Transparent Heuristics & Honest Limitations:**
   - The **Brief Clarity Score** displays its formula (`confirmed rubric decisions ÷ total rubric decisions checked`).
   - Speaker-role recognition, email quoting/signature conventions, Hinglish phrases, and custom Playbook matching use deterministic heuristics. A valid citation proves the quoted substring and offsets, not the semantic interpretation. Known limits and the uncompleted Round 3 browser QA are documented; users should review the source alongside the draft.
   - Recognised message roles are heuristic: a role-free chat participant can be assigned client when all other identified speakers are explicitly builders, and a sole role-free email sender is treated as client. Other ambiguous turns remain unassigned. Review the source and role labels before relying on extracted scope.
   - Local `.eml` decoding handles common plain-text and nested multipart cases; it is not a complete MIME/email standard implementation. Unsupported charsets and malformed or unusual encodings may not decode as intended.

---

## 4. Accessibility Summary (`F39`)

- **WCAG 2.1 Level AA Verified Contrast:** All 17 foreground/background UI token pairs pass `>= 4.5:1` normal-text contrast (`5.19:1` up to `16.46:1`), verified automatically on every `npm test` run (`tests/a11y.test.js`).
- **Status Never Shown by Colour Alone:** Every badge pairs colour with explicit symbols and text (`✓ Confirmed`, `? Unclear`, `✗ Missing`, `⚠ Contradiction`, `✎ Edited by you`, `💬 Client reply`).
- **Accessibility checks:** Existing UI uses a skip link, semantic landmarks, `Ctrl/Cmd + Enter`, tablist arrow-key handling, button citations, polite live regions, and reduced-motion CSS. Static markup/contrast/ID checks run in `tests/a11y.test.js`; the new file-intake and Playbook controls have not yet had browser-based keyboard or screen-reader QA. See [docs/A11Y.md](A11Y.md) for the contrast table.

## Client handoff and storage lifecycle

The preview masks common email addresses and phone-like numeric strings. Check for false matches, names and sensitive details. Regular links and exports are unaffected. Link data is readable and editable by recipients. The decoder limits compressed tokens to 32,000 characters and decompressed data to 256 KiB.

Disabling auto-save removes the stored draft. Clear workspace discards the stored draft but retains undo history in this tab. Clear saved data also disables auto-save. Close the tab to release session history. Downloaded copies, shared URLs and clipboard contents must be managed separately.
