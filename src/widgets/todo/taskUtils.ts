import { gristTsToDate } from '@lib';

export function parseSubtasks(raw: unknown): { text: string; done: boolean }[] {
  try {
    const parsed = JSON.parse(typeof raw === 'string' ? raw : '[]');
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return [];
}

export function parseDueDate(value: unknown): Date | null {
  if (typeof value !== 'string') return gristTsToDate(value);
  const d = new Date(value);
  return value === '' || isNaN(d.getTime()) ? null : d;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

type DueStatus = 'overdue' | 'soon' | 'ok';

export function dueStatus(d: Date): DueStatus {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diffDays = (target.getTime() - today.getTime()) / 86_400_000;
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 3) return 'soon';
  return 'ok';
}
