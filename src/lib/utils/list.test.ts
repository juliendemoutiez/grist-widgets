import { describe, expect, it } from 'vitest';
import { placeBefore } from './list';

describe('placeBefore', () => {
  const list = [{ id: 1 }, { id: 2 }, { id: 3 }];

  it('places an item before another, last, or from another list', () => {
    expect(placeBefore(list, 3, 1)).toEqual([3, 1, 2]);
    expect(placeBefore(list, 1, null)).toEqual([2, 3, 1]);
    expect(placeBefore(list, 9, 2)).toEqual([1, 9, 2, 3]);
  });

  it('leaves the list as is when an item is dropped where it was', () => {
    expect(placeBefore(list, 2, 2)).toEqual([1, 2, 3]);
  });
});
