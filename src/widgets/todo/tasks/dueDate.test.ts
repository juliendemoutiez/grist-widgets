import { describe, expect, it } from 'vitest';
import { dueStatus, formatDueDate, parseDueDate } from './dueDate';

const due = (iso: string) => parseDueDate(Date.parse(`${iso}T00:00:00Z`) / 1000)!;

describe('due date', () => {
  it('reads Grist dates and ISO text, and ignores the rest', () => {
    expect(parseDueDate('2026-06-15')).toEqual(due('2026-06-15'));
    expect(parseDueDate(null)).toBeNull();
    expect(parseDueDate('')).toBeNull();
    expect(parseDueDate('bientôt')).toBeNull();
  });

  it('shows the day stored in Grist', () => {
    expect(formatDueDate(due('2026-06-15'))).toBe('lun. 15 juin');
  });

  it("compares it to the user's day, at any hour", () => {
    for (const hour of [0, 23]) {
      const now = new Date(2026, 5, 15, hour, 30);
      expect(dueStatus(due('2026-06-14'), now)).toBe('overdue');
      expect(dueStatus(due('2026-06-15'), now)).toBe('soon');
      expect(dueStatus(due('2026-06-18'), now)).toBe('soon');
      expect(dueStatus(due('2026-06-19'), now)).toBe('ok');
    }
  });
});
