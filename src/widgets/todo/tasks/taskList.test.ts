import { describe, expect, it } from 'vitest';
import type { RowRecord } from 'grist-plugin-api';
import { DONE, INBOX, TODAY, UPCOMING } from '../constants';
import {
  countTasks, fieldsForMove, fieldsForNewTask, getProjects, getVisibleTasks, matchesFilter, nextOrder, reorderUpdates,
} from './taskList';
import type { SortMode, TaskFilter } from './taskList';

const now = new Date(2026, 5, 15, 14);
const seconds = (d: Date) => d.getTime() / 1000;
const thisMorning = seconds(new Date(2026, 5, 15, 9));
const yesterday = seconds(new Date(2026, 5, 14, 23));

const task = (id: number, fields: Record<string, unknown> = {}): RowRecord =>
  ({ id, Nom: `T${id}`, Ordre: id * 10, Liste: '', Projet: '', Terminee: false, ...fields });
const done = (id: number, at: number, fields = {}) => task(id, { Terminee: true, Terminee_le: at, ...fields });

const section = (id: typeof TODAY | typeof INBOX | typeof UPCOMING | typeof DONE): TaskFilter => ({ type: 'section', id });
const visible = (records: RowRecord[], filter: TaskFilter, mode: SortMode = 'manual', showDone = true) =>
  getVisibleTasks(records, filter, mode, showDone, now).map((r) => r.id);

describe('getVisibleTasks', () => {
  it('puts in the inbox the open tasks without section nor project', () => {
    const records = [task(1), task(2, { Liste: TODAY }), task(3, { Projet: 'A' }), done(4, thisMorning)];
    expect(visible(records, section(INBOX))).toEqual([1]);
  });

  it("ends today's view with what was completed today, latest first", () => {
    const records = [
      done(1, thisMorning), done(2, thisMorning + 60), done(3, yesterday), task(4, { Liste: TODAY }), done(5, yesterday, { Liste: TODAY }),
    ];
    expect(visible(records, section(TODAY))).toEqual([4, 2, 1]);
    expect(visible(records, section(TODAY), 'manual', false)).toEqual([4]);
  });

  it('puts the done tasks of a project or tag last, or hides them', () => {
    const fields = { Projet: 'A', Etiquettes: ['L', 'x', 'y'] };
    const records = [done(1, thisMorning, fields), task(2, fields), task(3)];
    for (const filter of [{ type: 'project', id: 'A' }, { type: 'tag', id: 'y' }] as TaskFilter[]) {
      expect(visible(records, filter)).toEqual([2, 1]);
      expect(visible(records, filter, 'manual', false)).toEqual([2]);
    }
  });

  it('lists done tasks from the latest', () => {
    expect(visible([done(1, yesterday), done(2, thisMorning), task(3)], section(DONE))).toEqual([2, 1]);
  });

  it('sorts by priority then order, or by name', () => {
    const records = [task(1, { Nom: 'zoé' }), task(2, { Priorite: 'P2', Nom: 'Été' }), task(4, { Priorite: 'P1' }), task(3, { Priorite: 'P1', Nom: 'eau' })];
    expect(visible(records, section(INBOX), 'priority')).toEqual([3, 4, 2, 1]);
    expect(visible(records, section(INBOX), 'name')).toEqual([3, 2, 4, 1]);
  });
});

describe('navigation', () => {
  const records = [
    task(1, { Projet: 'B' }), task(2, { Projet: 'B', Liste: TODAY }), task(3, { Projet: 'A' }), done(4, yesterday, { Projet: 'C' }), task(5),
  ];
  const counts = countTasks(records);

  it('counts the open tasks, and the done ones in their section', () => {
    expect(counts).toEqual({
      [`section:${INBOX}`]: 1, [`section:${TODAY}`]: 1, [`section:${DONE}`]: 1, 'project:A': 1, 'project:B': 2,
    });
  });

  it('lists the projects in use', () => {
    expect(getProjects(records, counts, 'alpha')).toEqual(['A', 'B', 'C']);
    expect(getProjects(records, counts, 'count')).toEqual(['B', 'A', 'C']);
  });
});

describe('fields to write', () => {
  it('shows a new task in the view it was created from', () => {
    const filters: TaskFilter[] = [section(INBOX), section(TODAY), section(UPCOMING), { type: 'project', id: 'A' }, { type: 'tag', id: 'x' }];
    for (const filter of filters) expect(matchesFilter(task(1, fieldsForNewTask(filter)), filter)).toBe(true);
  });

  it('takes a task out of its project only when moved to the inbox', () => {
    expect(fieldsForMove(section(INBOX))).toEqual({ Liste: '', Projet: '' });
    expect(fieldsForMove(section(TODAY))).toEqual({ Liste: TODAY });
    expect(fieldsForMove({ type: 'project', id: 'A' })).toEqual({ Projet: 'A' });
  });
});

describe('ordering', () => {
  const list = [task(1), task(2), task(3)];

  it('gives the order following the list', () => {
    expect(nextOrder(list)).toBe(40);
    expect(nextOrder([])).toBe(10);
  });

  it('writes only the orders that change', () => {
    expect(reorderUpdates(list, 3, 2)).toEqual([{ id: 3, fields: { Ordre: 20 } }, { id: 2, fields: { Ordre: 30 } }]);
    expect(reorderUpdates(list, 2, 2)).toEqual([]);
  });
});
