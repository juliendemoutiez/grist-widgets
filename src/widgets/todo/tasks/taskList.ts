import type { RowRecord } from 'grist-plugin-api';
import { decodeChoiceList, gristTsToDate } from '@lib/utils/grist';
import { placeBefore } from '@lib/utils/list';
import {
  COMPLETION_COL, DONE, DONE_COL, ETIQUETTES_COL, INBOX, LISTE_COL, NAME_COL, ORDRE_COL, PRIORITE_COL,
  PRIORITIES, PROJET_COL, SECTIONS, TODAY, UPCOMING,
} from '../constants';
import type { SectionId } from '../constants';

/** What the list shows. Sections and projects are also where a task can be dropped. */
export type TaskFilter =
  | { type: 'section'; id: SectionId }
  | { type: 'project'; id: string }
  | { type: 'tag'; id: string };

export type SortMode = 'manual' | 'priority' | 'name';
export type ProjectSort = 'alpha' | 'count';

export const filterKey = (filter: TaskFilter) => `${filter.type}:${filter.id}`;
export const isSection = (filter: TaskFilter, id: SectionId) => filter.type === 'section' && filter.id === id;

const text = (value: unknown) => String(value ?? '');
export const isDone = (r: RowRecord) => Boolean(r[DONE_COL]);
const orderOf = (r: RowRecord) => Number(r[ORDRE_COL]) || 0;

// ─── Filtering ────────────────────────────────────────────────────────────────

/** Whether a task belongs to a view, done or not. */
export function matchesFilter(r: RowRecord, filter: TaskFilter): boolean {
  if (filter.type === 'project') return text(r[PROJET_COL]) === filter.id;
  if (filter.type === 'tag') return decodeChoiceList(r[ETIQUETTES_COL]).includes(filter.id);
  if (filter.id === DONE) return isDone(r);
  const liste = text(r[LISTE_COL]);
  if (filter.id === INBOX) return !isDone(r) && !text(r[PROJET_COL]) && liste !== TODAY && liste !== UPCOMING;
  return liste === filter.id;
}

function isCompletedToday(r: RowRecord, now: Date): boolean {
  const completed = gristTsToDate(r[COMPLETION_COL]);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return isDone(r) && completed !== null && completed >= midnight;
}

// ─── Sorting ──────────────────────────────────────────────────────────────────

type Compare = (a: RowRecord, b: RowRecord) => number;

const byOrder: Compare = (a, b) => orderOf(a) - orderOf(b);
const byLatestCompletion: Compare = (a, b) => (Number(b[COMPLETION_COL]) || 0) - (Number(a[COMPLETION_COL]) || 0);
const byName: Compare = (a, b) => text(a[NAME_COL]).localeCompare(text(b[NAME_COL]), 'fr');

const priorityRank = (r: RowRecord) => {
  const rank = PRIORITIES.indexOf(text(r[PRIORITE_COL]));
  return rank === -1 ? PRIORITIES.length : rank;
};

/** Sort by `mode`, `natural` being the order of the manual mode and of equal priorities. */
function sortTasks(records: RowRecord[], mode: SortMode, natural: Compare): RowRecord[] {
  if (mode === 'name') return [...records].sort(byName);
  if (mode === 'priority') return [...records].sort((a, b) => priorityRank(a) - priorityRank(b) || natural(a, b));
  return [...records].sort(natural);
}

/**
 * Tasks of a view, in display order. `showDone` applies to projects and tags, whose done tasks
 * come last, and to today's view, which then ends with everything completed today.
 */
export function getVisibleTasks(
  records: RowRecord[], filter: TaskFilter, mode: SortMode, showDone: boolean, now = new Date(),
): RowRecord[] {
  const matching = records.filter((r) => matchesFilter(r, filter));
  if (isSection(filter, DONE)) return sortTasks(matching, mode, byLatestCompletion);
  if (filter.type === 'section' && filter.id !== TODAY) return sortTasks(matching, mode, byOrder);

  const open = sortTasks(matching.filter((r) => !isDone(r)), mode, byOrder);
  if (!showDone) return open;
  const done = filter.type === 'section'
    ? sortTasks(records.filter((r) => isCompletedToday(r, now)), mode, byLatestCompletion)
    : sortTasks(matching.filter(isDone), mode, byOrder);
  return [...open, ...done];
}

// ─── Navigation ───────────────────────────────────────────────────────────────

/** Number of tasks left per view (of done ones for the done section), keyed by filterKey. */
export function countTasks(records: RowRecord[]): Record<string, number> {
  const counts: Record<string, number> = {};
  const add = (filter: TaskFilter) => { counts[filterKey(filter)] = (counts[filterKey(filter)] ?? 0) + 1; };
  for (const r of records) {
    for (const { id } of SECTIONS) {
      const filter: TaskFilter = { type: 'section', id };
      if (matchesFilter(r, filter) && (id === DONE || !isDone(r))) add(filter);
    }
    const project = text(r[PROJET_COL]);
    if (project && !isDone(r)) add({ type: 'project', id: project });
  }
  return counts;
}

/** Projects holding at least one task, done or not. */
export function getProjects(records: RowRecord[], counts: Record<string, number>, sort: ProjectSort): string[] {
  const names = [...new Set(records.map((r) => text(r[PROJET_COL])).filter(Boolean))];
  names.sort((a, b) => a.localeCompare(b, 'fr'));
  if (sort === 'alpha') return names;
  const count = (name: string) => counts[filterKey({ type: 'project', id: name })] ?? 0;
  return names.sort((a, b) => count(b) - count(a));
}

// ─── Fields to write ──────────────────────────────────────────────────────────

/** Fields of a task created from a view, so that it shows up there. */
export function fieldsForNewTask(filter: TaskFilter): Record<string, unknown> {
  if (filter.type === 'project') return { [LISTE_COL]: '', [PROJET_COL]: filter.id };
  if (filter.type === 'tag') return { [LISTE_COL]: '', [ETIQUETTES_COL]: ['L', filter.id] };
  return { [LISTE_COL]: filter.id === INBOX ? '' : filter.id };
}

/** Fields moving an existing task to a section or project. */
export function fieldsForMove(target: TaskFilter): Record<string, unknown> {
  if (target.type === 'project') return { [PROJET_COL]: target.id };
  if (isSection(target, INBOX)) return { [LISTE_COL]: '', [PROJET_COL]: '' };
  return { [LISTE_COL]: target.id };
}

/** Order value placing a task after all of a list. */
export function nextOrder(list: RowRecord[]): number {
  return Math.max(0, ...list.map(orderOf)) + 10;
}

/** Updates placing a task before another one of its list, or last when null. Tasks that keep their order are left out. */
export function reorderUpdates(list: RowRecord[], id: number, beforeId: number | null) {
  const current = new Map(list.map((r) => [r.id, orderOf(r)]));
  return placeBefore(list, id, beforeId)
    .map((taskId, i) => ({ id: taskId, fields: { [ORDRE_COL]: (i + 1) * 10 } }))
    .filter((update) => update.fields[ORDRE_COL] !== current.get(update.id));
}
