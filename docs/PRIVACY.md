# Privacy, Security, Accessibility & Responsible-Design Explanation

Team Solo Sprint · Pandrala Dharma Kovidh

---

## 1. Privacy by Architecture (Zero Network, Zero Server)

Informal client requests frequently contain unreleased product ideas, pricing caps, client names, and internal deadlines. BriefReady protects this data structurally rather than through policy promises:

- **100% In-Browser Execution (`F38`):** Every stage of text segmentation, extraction, vague-term detection, contradiction checking, scope-creep diffing, and client-reply integration runs locally inside the user's browser tab.
- **CI-Enforced Zero Network Guarantee:** `tests/privacy.test.js` scans every shipped JavaScript file and `index.html` on every test run and fails the build if any network primitive (`fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, `WebSocket`) or external `http://` / `https://` URL is introduced.
- **Strict Opt-In Local Storage (`F37`):** By default, **nothing is written to disk or browser storage** — closing the tab leaves zero trace. Only if the user explicitly ticks *"Auto-save this draft on this device"* does `js/utils/storage.js` store the draft in `localStorage`, paired with a one-click **"Clear saved data"** button. `tests/privacy.test.js` enforces that no other module in the codebase can access `localStorage`, `sessionStorage`, or `indexedDB`.
- **Zero-Server Link Sharing (`#brief=...`):** When a user generates a shareable read-only brief link (`js/utils/shareHash.js`), the compressed payload is placed strictly inside the **URL fragment (`#...`)**. Per HTTP/browser standards (RFC 3986 Section 3.5), URL fragments are processed exclusively by the client browser and are **never transmitted to static hosting servers** in HTTP requests or server access logs.

---

## 2. Security Controls

- **XSS-Safe Plain-Text Handling:** Pasted client messages and decoded URL-hash payloads are treated strictly as untrusted plain text. DOM updates use safe `textContent` / `.value` assignments, and the inline highlight renderer (`js/ui/originalView.js`) escapes all 5 HTML special characters (`&`, `<`, `>`, `"`, `'`) via `escapeHtml()` before wrapping verified character slices in `<mark>`.
- **No Dynamic Code Execution:** `eval()` and `new Function()` are banned across the codebase and checked by `tests/privacy.test.js`.
- **Bounded & Validated URL Hash Decoding:** `js/utils/shareHash.js` enforces strict length caps (`<= 32 KB`), schema validation, array count caps, and field truncation before rendering any shared `#brief=...` link.
- **Zero Supply-Chain Surface:** `package.json` contains **zero third-party runtime or dev dependencies** (`0` packages in `node_modules`), eliminating dependency-confusion and transitive vulnerability risks.

---

## 3. Responsible Design & Human Oversight

1. **Refusal to Guess (No-Assumption Guardrail):**
   - Generative AI assistants often extrapolate missing requirements into confident-sounding specs. BriefReady's separate `verify.js` and `guardrail.js` stages make hallucination impossible: if a point lacks an exact verified substring quote or faces an unresolved hard contradiction, the brief section is forced to **`To be confirmed`**.
2. **Clear Provenance Between Client Words and User Edits:**
   - Output is explicitly labelled a **Draft**.
   - Items confirmed by the initial message, settled by a **Client Reply (`💬 Client reply #1`)**, or manually promoted/edited by the builder (**`✎ Confirmed by you` / `✎ Edited by you`**) carry distinct visual and text badges so human overrides can never be misrepresented as the client's original words.
   - Manual user edits on brief sections are **never overwritten** when reclassifying items or integrating later client replies, and **10-step Undo (`↩ Undo`)** lets the user reverse any action.
3. **No Autonomous Client Contact:**
   - BriefReady never sends emails or messages automatically. The human builder reviews, edits, chooses the tone (*Concise chat* vs *Formal email*), and copies/sends the questions themselves.
4. **Transparent Heuristics & Honest Limitations:**
   - The **Brief Clarity Score** displays its exact formula right on screen (`confirmed rubric decisions ÷ total rubric decisions checked`).
   - Known boundaries of a deterministic English rule-based parser are stated openly in the product footer and documentation so users always read the highlighted original alongside the draft.

---

## 4. Accessibility Summary (`F39`)

- **WCAG 2.1 Level AA Verified Contrast:** All 17 foreground/background UI token pairs pass `>= 4.5:1` normal-text contrast (`5.19:1` up to `16.46:1`), verified automatically on every `npm test` run (`tests/a11y.test.js`).
- **Status Never Shown by Colour Alone:** Every badge pairs colour with explicit symbols and text (`✓ Confirmed`, `? Unclear`, `✗ Missing`, `⚠ Contradiction`, `✎ Edited by you`, `💬 Client reply`).
- **Full Keyboard & Screen-Reader Support:** Skip link, semantic HTML5 landmarks, `Ctrl/Cmd + Enter` shortcut, Left/Right arrow navigation on Power Suite tabs (`role="tablist"`), clickable `<button>` citations with descriptive `aria-label`s, polite `aria-live` announcements, and `prefers-reduced-motion: reduce` support. See [docs/A11Y.md](A11Y.md) for the full contrast table.
