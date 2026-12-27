/**
 * Days are represented as Grist dates are: a Date at midnight UTC. Only `today` depends on the
 * user's timezone.
 */
const DAY_MS = 86_400_000;

/** The user's current day. */
export function today(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function isSameDay(a: Date, b: Date): boolean {
  return Math.floor(a.getTime() / DAY_MS) === Math.floor(b.getTime() / DAY_MS);
}

export function startOfMonth(day: Date): Date {
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
}

export function addMonths(month: Date, count: number): Date {
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + count, 1));
}

/** Days of a month laid out in weeks starting on Monday, null filling the cells before the first one. */
export function getMonthCells(month: Date): (Date | null)[] {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const leading = (startOfMonth(month).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length }, (_, i) => new Date(Date.UTC(year, monthIndex, i + 1))),
  ];
}
