import { gristTsToDate } from '@lib/utils/grist';

/** Due dates are Grist dates, i.e. UTC midnight: read their day in UTC, whatever the user's timezone. */
export function parseDueDate(value: unknown): Date | null {
  if (typeof value !== 'string') return gristTsToDate(value);
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

export function formatDueDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function dueStatus(d: Date, now = new Date()): 'overdue' | 'soon' | 'ok' {
  const dueDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = (dueDay - today) / 86_400_000;
  if (daysLeft < 0) return 'overdue';
  return daysLeft <= 3 ? 'soon' : 'ok';
}
