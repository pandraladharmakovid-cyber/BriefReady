/**
 * Pipeline stage 6 — No-assumption guardrail (F18).
 * The brief is built only from verified Confirmed items; every unresolved
 * or directly contradicted field becomes "To be confirmed". This module is
 * the final gate: even if an upstream bug tried to pass an unverified value
 * through, it is downgraded here.
 */
import { verifyPoints } from './verify.js';

export const TBC = 'To be confirmed';

export function enforceGuardrail(brief, points, decisions, text, contradictions = []) {
  const safePoints = verifyPoints(points, text);
  const confirmedIds = new Set(
    safePoints.filter((p) => p.status === 'confirmed' && p.quote).map((p) => p.id)
  );
  // Confirmed DoD decision traces via 'decision-done'
  const dod = (decisions || []).find((d) => d.id === 'done' && d.status === 'confirmed' && d.quote);
  if (dod) confirmedIds.add('decision-done');

  const blockedSections = new Map();
  for (const c of contradictions) {
    if (!c.blocksBrief || c.resolved) continue;
    if (!blockedSections.has(c.section)) blockedSections.set(c.section, []);
    blockedSections.get(c.section).push(c.id);
  }

  const fields = brief.fields.map((f) => {
    // Human-edited fields always preserve user intent (tagged 'user')
    if (f.edited && f.source === 'user' && f.value) return f;

    // A direct unresolved contradiction on this section cannot be presented as a settled fact
    const blockingIds = blockedSections.get(f.id);
    if (blockingIds && blockingIds.length > 0 && f.source !== 'user') {
      return {
        ...f,
        value: null,
        status: 'tbc',
        sourceIds: [],
        conflictIds: blockingIds,
      };
    }

    // Every value must trace back to a verified confirmed source point.
    const honest = f.status === 'confirmed'
      && f.value
      && (f.sourceIds || []).length > 0
      && (f.sourceIds || []).every((id) => confirmedIds.has(id));
    if (honest) return { ...f, conflictIds: [] };

    return {
      ...f,
      value: null,
      status: 'tbc',
      sourceIds: [],
      conflictIds: [],
      ...(f.source === 'user' && f.value ? { value: f.value, status: 'confirmed', source: 'user' } : {}),
    };
  });

  return { ...brief, fields };
}

/** True when a field is an unresolved placeholder. */
export function isTbc(field) {
  return field.status === 'tbc' || !field.value;
}
