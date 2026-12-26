import { describe, expect, it } from 'vitest';
import type { RowRecord } from 'grist-plugin-api';
import {
  buildChildrenMap, collectSubtree, getArchivedRoots, getRoots, getTreeChildren, isSelfOrDescendant, nextOrder, placeBefore,
} from './noteTree';

const note = (id: number, Parent = 0, Status = 'active', Order = id * 10, Type = 'note'): RowRecord =>
  ({ id, Parent, Status, Order, Type });
const ids = (records: RowRecord[]) => records.map((r) => r.id);

// 1 ─ 2 ─ 3
//   └ 4 (deleted) ─ 5 (deleted)
// 6
const records = [note(6, 0, 'active', 5), note(1), note(2, 1), note(3, 2), note(4, 1, 'deleted'), note(5, 4, 'deleted')];
const map = buildChildrenMap(records);

describe('tree', () => {
  it('lists visible roots and children by order', () => {
    expect(ids(getRoots([...records, note(7, 0, 'archived'), note(8, 0, 'active', 1, 'daily')]))).toEqual([6, 1]);
    expect(ids(getTreeChildren(map, 1))).toEqual([2]);
  });

  it('lists archived notes at the top of their archived branch', () => {
    const archived = [note(1), note(2, 1, 'archived'), note(3, 2, 'archived')];
    expect(ids(getArchivedRoots(archived))).toEqual([2]);
  });
});

describe('collectSubtree', () => {
  it('takes all descendants but the deleted ones', () => {
    expect(collectSubtree(map, 1)).toEqual([1, 2, 3]);
  });

  it('stops on a loop', () => {
    expect(collectSubtree(buildChildrenMap([note(1, 2), note(2, 1)]), 1)).toEqual([1, 2]);
  });
});

describe('isSelfOrDescendant', () => {
  it('refuses to nest a note in its own branch', () => {
    expect(isSelfOrDescendant(map, 1, 1)).toBe(true);
    expect(isSelfOrDescendant(map, 1, 3)).toBe(true);
    expect(isSelfOrDescendant(map, 3, 1)).toBe(false);
    expect(isSelfOrDescendant(map, 1, 6)).toBe(false);
  });

  it('stops on a loop', () => {
    expect(isSelfOrDescendant(buildChildrenMap([note(1, 2), note(2, 1)]), 1, 9)).toBe(false);
  });
});

describe('ordering', () => {
  const list = [note(1), note(2), note(3)];

  it('places a note before another, last, or from another list', () => {
    expect(placeBefore(list, 3, 1)).toEqual([3, 1, 2]);
    expect(placeBefore(list, 1, null)).toEqual([2, 3, 1]);
    expect(placeBefore(list, 9, 2)).toEqual([1, 9, 2, 3]);
  });

  it('gives the order following the siblings', () => {
    expect(nextOrder(list)).toBe(40);
    expect(nextOrder([])).toBe(10);
  });
});
