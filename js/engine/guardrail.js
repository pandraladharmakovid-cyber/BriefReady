/**
 * Pipeline stage 6 — No-assumption guardrail (F18).
 * The brief is built only from verified Confirmed items; every unresolved
 * field becomes "To be confirmed". This module is the final gate: even if an
 * upstream bug tried to pass an unverified value through, it is downgraded here.
 */
import { verifyPoints } from './verify.js';

export const TBC = 'To be confirmed';

export function enforceGuardrail(brief, points, decisions, text) {
  const safePoints = verifyPoints(points, text);
  const confirmedIds = new Set(
    safePoints.filter((p) => p.status === 'confirmed' && p.quote).map((p) => p.id)
  );

  const fields = brief.fields.map((f) => {
    // Every value must trace back to a verified confirmed source point.
    const honest = f.status === 'confirmed'
      && f.value
      && (f.sourceIds || []).length > 0
      && (f.sourceIds || []).every((id) => confirmedIds.has(id));
    if (honest) return f;
    return {
      ...f,
      value: null,
      status: 'tbc',
      sourceIds: [],
      ...(f.source === 'user' && f.value ? { value: f.value, status: 'confirmed', source: 'user' } : {}),
    };
  });

  return { ...brief, fields };
}

/** True when a field is an unresolved placeholder. */
export function isTbc(field) {
  return field.status === 'tbc' || !field.value;
}
