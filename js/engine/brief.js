/**
 * F21 — Auto-generated draft brief (from confirmed items ONLY).
 * F22 — unresolved sections are marked "To be confirmed".
 * F27 — Definition of done section.
 * The user can edit every field afterwards (F23 — handled by the UI).
 */

const SECTIONS = [
  { id: 'deliverables', label: 'Scope & deliverables', categories: ['deliverable'] },
  { id: 'features', label: 'Features & functionality', categories: ['feature'] },
  { id: 'constraints', label: 'Constraints & budget', categories: ['constraint'] },
  { id: 'timeline', label: 'Timeline & deadlines', categories: ['date'] },
  { id: 'responsibilities', label: 'Responsibilities', categories: ['responsibility'] },
];

export function buildBrief(points, decisions) {
  const confirmed = points.filter((p) => p.status === 'confirmed' && p.quote);

  const fields = SECTIONS.map((sec) => {
    const src = confirmed.filter((p) => sec.categories.includes(p.category));
    return {
      id: sec.id,
      label: sec.label,
      value: src.length ? src.map((p) => p.label).join('; ') : null,
      status: src.length ? 'confirmed' : 'tbc',
      sourceIds: src.map((p) => p.id),
      source: 'client',
      edited: false,
    };
  });

  // F27 — definition of done uses confirmed dod points first, else the core-decision rubric.
  const dodPoints = confirmed.filter((p) => p.category === 'dod');
  const dod = decisions.find((d) => d.id === 'done');
  const dodConfirmed = dod && dod.status === 'confirmed' && dod.quote;
  fields.push({
    id: 'dod',
    label: 'Definition of done',
    value: dodPoints.length
      ? dodPoints.map((p) => p.label).join('; ')
      : dodConfirmed
        ? dod.quote.text.trim()
        : null,
    status: dodPoints.length || dodConfirmed ? 'confirmed' : 'tbc',
    sourceIds: dodPoints.length ? dodPoints.map((p) => p.id) : dodConfirmed ? ['decision-done'] : [],
    source: 'client',
    edited: false,
  });

  return { fields, disclaimer: 'Draft — built only from what the client actually stated. Review against the original before sending.' };
}
