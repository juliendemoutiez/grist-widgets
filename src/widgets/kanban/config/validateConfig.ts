import type { KanbanConfig } from './types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === 'string');

/** Returns the reason a config is unusable, or null when it is valid. */
export function validateConfig(config: unknown): string | null {
  if (!isObject(config)) return 'The configuration must be a JSON object';

  const { statuses, doneStatuses, columns } = config;
  if (!isStringArray(statuses) || statuses.length === 0) {
    return '"statuses" must be a non-empty array of strings';
  }
  const duplicate = statuses.find((s, i) => statuses.indexOf(s) !== i);
  if (duplicate !== undefined) return `"statuses" contains "${duplicate}" more than once`;
  if (doneStatuses !== undefined && !isStringArray(doneStatuses)) {
    return '"doneStatuses" must be an array of strings';
  }

  if (!isObject(columns)) return '"columns" must be an object';
  for (const key of ['status', 'title']) {
    if (!columns[key] || typeof columns[key] !== 'string') return `"columns.${key}" must be a string`;
  }
  for (const key of ['subtitle', 'dueDate', 'assignee']) {
    if (columns[key] != null && typeof columns[key] !== 'string') return `"columns.${key}" must be a string`;
  }
  const { badges } = columns;
  if (badges != null && !(Array.isArray(badges) && badges.every((b) => isObject(b) && typeof b.key === 'string'))) {
    return '"columns.badges" must be an array of { "key", "icon" } objects';
  }
  return null;
}

export function isValidConfig(config: unknown): config is KanbanConfig {
  return validateConfig(config) === null;
}
