export type RelatedRow = Record<string, unknown> & { id: number };

/** Rows whose Ref or RefList cell points to a record. */
export function selectRelatedRows(columns: Record<string, unknown[]>, filterCol: string, recordId: number): RelatedRow[] {
  const refs = columns[filterCol];
  if (!refs) throw new Error(`No column "${filterCol}", only: ${Object.keys(columns).join(', ')}`);

  const rows: RelatedRow[] = [];
  refs.forEach((ref, i) => {
    const matches = Array.isArray(ref) ? ref[0] === 'L' && ref.indexOf(recordId, 1) !== -1 : ref === recordId;
    if (!matches) return;
    rows.push(Object.fromEntries(Object.entries(columns).map(([colId, cells]) => [colId, cells[i]])) as RelatedRow);
  });
  return rows;
}

/** Trimmed text of a cell, empty when it does not hold text. */
export const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
