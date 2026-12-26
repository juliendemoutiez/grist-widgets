import type { NestedFormWidgetConfig } from './types';

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Settings that must be non-empty strings, by section type. */
const REQUIRED_IN_SECTION: Record<string, string[]> = {
  timeline: ['table', 'filterCol', 'dateCol', 'editScreen'],
  list:     ['table', 'filterCol', 'titleCol', 'editScreen'],
  tasks:    ['col'],
  comment:  ['col', 'title', 'icon'],
};

function checkStrings(object: Json, keys: string[], where: string): string | null {
  const key = keys.find((k) => typeof object[k] !== 'string' || object[k] === '');
  return key ? `${where}: "${key}" must be a non-empty string` : null;
}

/** Following a link to a missing screen would leave the user on a blank page. */
function checkLinks(object: Json, keys: string[], screens: Json, where: string): string | null {
  const key = keys.find((k) => object[k] != null && !(typeof object[k] === 'string' && Object.hasOwn(screens, object[k])));
  return key ? `${where}: "${key}" refers to an unknown screen "${String(object[key])}"` : null;
}

function validateField(field: unknown, screens: Json, where: string): string | null {
  if (!isObject(field)) return `${where} must be an object`;
  return checkStrings(field, ['colId', 'label'], where)
    ?? checkLinks(field, ['refAddScreen', 'refEditScreen'], screens, where);
}

function validateSection(section: unknown, screen: Json, screens: Json, where: string): string | null {
  if (!isObject(section)) return `${where} must be an object`;
  const type = String(section.type);
  if (!Object.hasOwn(REQUIRED_IN_SECTION, type)) {
    return `${where}: "type" must be "timeline", "list", "tasks" or "comment"`;
  }
  const error = checkStrings(section, REQUIRED_IN_SECTION[type], `${where} (${type})`)
    ?? checkLinks(section, ['addScreen', 'editScreen'], screens, `${where} (${type})`);
  if (error) return error;
  if (type === 'timeline' && !section.readOnly && !section.addScreen) {
    return `${where} (timeline): "addScreen" is required unless "readOnly" is true`;
  }
  if (type === 'tasks' && section.table !== undefined && section.table !== screen.table) {
    return `${where} (tasks): "table" must be the screen's own table, "${String(screen.table)}"`;
  }
  return null;
}

function validateScreen(name: string, screen: unknown, screens: Json): string | null {
  const where = `Screen "${name}"`;
  if (!isObject(screen)) return `${where} must be an object`;
  if (screen.mode !== 'currentRecord' && screen.mode !== 'subForm') {
    return `${where}: "mode" must be "currentRecord" or "subForm"`;
  }
  if (typeof screen.titleText !== 'string' && !screen.titleColId) {
    return `${where} needs a "titleColId" or a "titleText"`;
  }
  const error = checkStrings(screen, ['table'], where);
  if (error) return error;
  for (const key of ['titleColId', 'alertColId', 'headerDateColId']) {
    if (screen[key] != null && typeof screen[key] !== 'string') return `${where}: "${key}" must be a string`;
  }

  if (!Array.isArray(screen.fields)) return `${where}: "fields" must be an array`;
  for (const [i, field] of screen.fields.entries()) {
    const fieldError = validateField(field, screens, `${where}, field ${i + 1}`);
    if (fieldError) return fieldError;
  }
  if (screen.sections === undefined) return null;
  if (!Array.isArray(screen.sections)) return `${where}: "sections" must be an array`;
  for (const [i, section] of screen.sections.entries()) {
    const sectionError = validateSection(section, screen, screens, `${where}, section ${i + 1}`);
    if (sectionError) return sectionError;
  }
  return null;
}

/** Returns the reason a config is unusable, or null when it is valid. */
export function validateConfig(config: unknown): string | null {
  if (!isObject(config)) return 'The configuration must be a JSON object';
  const { initialScreen, screens } = config;
  if (!isObject(screens)) return '"screens" must be an object';
  if (typeof initialScreen !== 'string' || !Object.hasOwn(screens, initialScreen)) {
    return '"initialScreen" must be the name of one of the "screens"';
  }
  for (const [name, screen] of Object.entries(screens)) {
    const error = validateScreen(name, screen, screens);
    if (error) return error;
  }
  return null;
}

export function isValidConfig(config: unknown): config is NestedFormWidgetConfig {
  return validateConfig(config) === null;
}
