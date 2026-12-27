import { describe, expect, it } from 'vitest';
import { addMonths, getMonthCells, isSameDay, today } from './calendar';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe('calendar', () => {
  it("takes today from the user's clock, at any hour", () => {
    expect(today(new Date(2026, 5, 15, 0, 30))).toEqual(day('2026-06-15'));
    expect(today(new Date(2026, 5, 15, 23, 30))).toEqual(day('2026-06-15'));
  });

  it('starts weeks on Monday', () => {
    const cells = getMonthCells(day('2026-02-01')); // a Sunday
    expect(cells.slice(0, 7)).toEqual([null, null, null, null, null, null, day('2026-02-01')]);
    expect(cells.at(-1)).toEqual(day('2026-02-28'));
    expect(getMonthCells(day('2026-06-01'))[0]).toEqual(day('2026-06-01')); // a Monday
  });

  it('changes year with the month', () => {
    expect(addMonths(day('2026-12-01'), 1)).toEqual(day('2027-01-01'));
    expect(addMonths(day('2026-01-01'), -1)).toEqual(day('2025-12-01'));
  });

  it('compares days whatever the time stored', () => {
    expect(isSameDay(day('2026-06-15'), new Date('2026-06-15T22:00:00Z'))).toBe(true);
    expect(isSameDay(day('2026-06-15'), day('2026-06-16'))).toBe(false);
  });
});
