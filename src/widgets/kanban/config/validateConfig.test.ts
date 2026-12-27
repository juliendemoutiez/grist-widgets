import { describe, expect, it } from 'vitest';
import instance from '../../../../instances/ma-boussole-kanban.json';
import { isValidConfig, validateConfig } from './validateConfig';

const columns = { status: 'Statut', title: 'Nom' };

describe('validateConfig', () => {
  it('accepts the production config', () => {
    expect(validateConfig(instance)).toBeNull();
  });

  it('accepts every optional setting', () => {
    const config = {
      statuses: ['A', 'B'],
      doneStatuses: ['B'],
      columns: { ...columns, subtitle: 'S', dueDate: 'D', assignee: 'R', badges: [{ key: 'K', icon: 'label' }] },
    };
    expect(isValidConfig(config)).toBe(true);
  });

  it.each([
    ['null', null, 'JSON object'],
    ['an array', [], 'JSON object'],
    ['missing statuses', { columns }, '"statuses"'],
    ['empty statuses', { statuses: [], columns }, '"statuses"'],
    ['a non-string status', { statuses: ['A', 1], columns }, '"statuses"'],
    ['duplicate statuses', { statuses: ['A', 'B', 'A'], columns }, '"A" more than once'],
    ['doneStatuses as a string', { statuses: ['A'], doneStatuses: 'A', columns }, '"doneStatuses"'],
    ['missing columns', { statuses: ['A'] }, '"columns"'],
    ['missing status column', { statuses: ['A'], columns: { title: 'T' } }, '"columns.status"'],
    ['missing title column', { statuses: ['A'], columns: { status: 'S' } }, '"columns.title"'],
    ['a non-string dueDate', { statuses: ['A'], columns: { ...columns, dueDate: 1 } }, '"columns.dueDate"'],
    ['badges as a string', { statuses: ['A'], columns: { ...columns, badges: 'K' } }, '"columns.badges"'],
    ['a null badge', { statuses: ['A'], columns: { ...columns, badges: [null] } }, '"columns.badges"'],
  ])('rejects %s', (_label, config, message) => {
    expect(validateConfig(config)).toContain(message);
  });
});
