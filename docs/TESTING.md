# Testing plan & evidence (Round 2)

## Automated suite — RUNNING EVIDENCE

| Item | Result |
|---|---|
| Command | `npm test` (Node built-in `node:test`, **zero dependencies**) |
| Total tests | **76** |
| Pass / Fail | **76 pass · 0 fail** (verified on 2026-12-05, re-verified after every change) |
| CI | `.github/workflows/ci.yml` runs the suite on every push (GitHub Actions, Node 20) |
| Bundle round-trip | The submitted file bundle was extracted into a clean folder and the suite passed there too — the submission is self-contained. |

### Test files and what they prove

| File | Proves |
|---|---|
| `tests/citations.test.js` | **Improvement A** — every cited quote (points, vague flags, decisions) on all 15 fixtures is an exact substring at the claimed offsets; every Confirmed item carries a quote. |
| `tests/guardrail.test.js` | **F18/honesty** — no vague dictionary term in any confirmed brief value; unclear/missing labels never leak into the brief; TBC fields hold no value; dictionary ≥30 with reason+question (**Improvement B**). |
| `tests/extractors.test.js` | F7–F11 spot-checks per sample (dates, budgets, responsibilities, conditional wording), question ordering/caps, **determinism** (same input → identical output). |
| `tests/vagueTerms.test.js` | F15/F16 — offsets locate exactly, word boundaries, phrase matching, overlap handling. |
| `tests/reclassify.test.js` | **Improvement C** — F26 reclassification stays distinct from client content, rebuilds keep the guardrail honest, user-edited fields survive, F28 undo works, history capped at 10. |
| `tests/tones.test.js` | F33 — chat vs formal-email templates render correctly with fallbacks. |
| `tests/privacy.test.js` | **F38** — no network APIs/external URLs in shipped code; browser storage only inside the opt-in module. |

## Sample requests (fixtures)

`tests/fixtures/requests.json` — **15 samples** per the Round 1 plan:
very vague · detailed · contradictory · very short · budget-only ·
responsibilities-only · vague-only · conditional · done-criteria ·
mixed dates · constraints · long multi-section · short app request ·
branding · duplicate-ish.

## Manual walkthrough (core workflow end to end)

- [x] Paste → Analyse → review shows original beside citations
- [x] Click any citation → phrase highlighted in the original (F14)
- [x] Vague terms show reason + clarifying question (F15/F16)
- [x] Missing-decision rubric lists unsettled decisions (F17)
- [x] Brief generated from confirmed only; unresolved = "To be confirmed" (F21/F22)
- [x] Edit any brief field; edits tagged "Edited by you" (F23)
- [x] Checklist add/remove/tick; questions copy with tone; copy brief; download .md/.txt; print preview (F24/F25/F30–F36)
- [x] Reclassify a point → brief updates, badge says "Confirmed by you" (F26)
- [x] Undo restores previous state up to 10 steps (F28)
- [x] Clear workspace (confirm + undoable) · word counter · samples (F3–F5)
- [x] Auto-save OFF by default; enabling stores draft; Clear saved data works (F37)
- [x] Responsive: 1400 / 960 / 640 / 380 px layouts stack correctly (F40)
- [x] Keyboard: Tab order, Ctrl+Enter analyse, focus moves to review after analyse, visible focus rings (F39)

## Structured user feedback — REQUIRED FOR ROUND 2 EVIDENCE

> Honest status: not yet collected. Record only genuine responses below.

| # | Who (role) | Task given | What they said | Change made because of it |
|---|---|---|---|---|
| 1 | _pending_ | | | |
| 2 | _pending_ | | | |
| 3 | _pending_ | | | |

**Plan:** give 2–3 freelancers the live link, ask them to analyse one of their
own pasted requests, then answer: (a) did Confirmed/Unclear/Missing match your
judgement? (b) were the questions worth sending? (c) anything confusing?
Paste real answers here — no invented quotes.
