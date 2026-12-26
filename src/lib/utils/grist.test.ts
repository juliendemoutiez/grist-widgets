import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCellValue, gristTsToDate, isBeforeToday } from './grist';

const utcSeconds = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000;

describe('isBeforeToday', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  // Local times on purpose: the result must hold whatever the machine's timezone.
  it.each([
    ['just after midnight', new Date(2026, 5, 15, 0, 1)],
    ['at noon', new Date(2026, 5, 15, 12, 0)],
    ['just before midnight', new Date(2026, 5, 15, 23, 59)],
  ])('compares calendar days %s', (_label, now) => {
    vi.setSystemTime(now);
    expect(isBeforeToday(utcSeconds('2026-06-14'))).toBe(true);
    expect(isBeforeToday(utcSeconds('2026-06-15'))).toBe(false);
    expect(isBeforeToday(utcSeconds('2026-06-16'))).toBe(false);
  });

  it('is false without a date', () => {
    expect(isBeforeToday(null)).toBe(false);
    expect(isBeforeToday(0)).toBe(false);
  });
});

describe('gristTsToDate', () => {
  it('reads seconds, milliseconds and Date objects alike', () => {
    const date = new Date('2026-06-15T00:00:00Z');
    expect(gristTsToDate(date.getTime() / 1000)).toEqual(date);
    expect(gristTsToDate(date.getTime())).toEqual(date);
    expect(gristTsToDate(date)).toEqual(date);
  });

  it('keeps Date objects before 1970', () => {
    const date = new Date('1965-03-02T00:00:00Z');
    expect(gristTsToDate(date)).toEqual(date);
  });
});

describe('formatCellValue', () => {
  it.each([
    [null, ''],
    ['', ''],
    [0, '0'],
    ['Mairie', 'Mairie'],
    [true, 'Oui'],
    [false, 'Non'],
    [['a', 'b'], 'a, b'],
    [[], ''],
  ])('formats %j as %j', (value, expected) => {
    expect(formatCellValue(value)).toBe(expected);
  });

  it('shows the time for DateTime cells only', () => {
    const date = new Date('2026-06-15T00:00:00Z');
    expect(formatCellValue(date)).toBe('15 juin 2026');
    const dateTime = Object.assign(new Date(2026, 5, 15, 14, 30), { timezone: 'Europe/Paris' });
    expect(formatCellValue(dateTime)).toContain('14:30');
  });
});
