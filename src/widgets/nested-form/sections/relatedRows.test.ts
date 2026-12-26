import { describe, expect, it } from 'vitest';
import { selectRelatedRows } from './relatedRows';

describe('selectRelatedRows', () => {
  it('matches Ref and RefList cells', () => {
    const columns = { id: [1, 2, 3, 4, 5], Org: [7, 8, ['L', 8, 7], ['L', 8], null], Nom: ['a', 'b', 'c', 'd', 'e'] };
    expect(selectRelatedRows(columns, 'Org', 7)).toEqual([
      { id: 1, Org: 7, Nom: 'a' },
      { id: 3, Org: ['L', 8, 7], Nom: 'c' },
    ]);
  });

  it('explains a missing column', () => {
    expect(() => selectRelatedRows({ id: [1] }, 'Org', 7)).toThrow('No column "Org"');
  });
});
