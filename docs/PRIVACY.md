# Privacy, security & responsible design

> To be completed for the Round 2/3 submission. Substance already enforced in code:

- **Privacy:** all analysis runs in the browser; no server, no AI API, no accounts,
  no analytics. Enforced by `tests/privacy.test.js` (no network APIs in shipped code).
- **Storage:** none by default; opt-in only (Feature #37, Phase 2) with a clear-data button.
- **Security:** pasted text is always rendered as escaped plain text (`escapeHtml`),
  preventing script injection. No external URLs or dependencies.
- **Human oversight:** output is labelled a draft; every field is editable;
  user edits are tagged "Edited by you" so they never pass as client words.
- **Honesty:** every confirmed claim is cited and verified; the clarity score is a
  heuristic with its formula shown; known limits are stated in the product UI.
