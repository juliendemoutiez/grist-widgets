import { describe, expect, it } from 'vitest';
import { isValidConfig, validateConfig } from './validateConfig';

const instances = import.meta.glob('../../../../instances/*-form.json', { eager: true, import: 'default' });

const field = { colId: 'Ville', icon: 'label', label: 'Ville' };
const timeline = { type: 'timeline', table: 'I', filterCol: 'Org', dateCol: 'Date', addScreen: 'Sub', editScreen: 'Sub' };
const main = { mode: 'currentRecord', table: 'Org', titleColId: 'Nom', fields: [field] };
const sub = { ...main, mode: 'subForm', table: 'I' };
/** A config whose main screen has the given settings changed. */
const withMain = (changes: object) => ({ initialScreen: 'Main', screens: { Main: { ...main, ...changes }, Sub: sub } });

describe('validateConfig', () => {
  it('finds the production configs', () => {
    expect(Object.keys(instances)).toHaveLength(5);
  });

  it.each(Object.entries(instances))('accepts %s', (_path, config) => {
    expect(validateConfig(config)).toBeNull();
  });

  it('accepts a read-only timeline without addScreen', () => {
    expect(isValidConfig(withMain({ sections: [{ ...timeline, addScreen: undefined, readOnly: true }] }))).toBe(true);
  });

  it.each([
    ['null', null, 'JSON object'],
    ['missing screens', { initialScreen: 'Main' }, '"screens"'],
    ['an unknown initial screen', { ...withMain({}), initialScreen: 'Nope' }, '"initialScreen"'],
    ['an inherited name as a screen', { ...withMain({}), initialScreen: 'toString' }, '"initialScreen"'],
    ['an unknown mode', withMain({ mode: 'x' }), '"mode"'],
    ['a missing table', withMain({ table: undefined }), '"table"'],
    ['no title', withMain({ titleColId: undefined }), '"titleColId" or a "titleText"'],
    ['fields that are not a list', withMain({ fields: {} }), '"fields"'],
    ['a null field', withMain({ fields: [field, null] }), 'field 2 must be an object'],
    ['a field without a column', withMain({ fields: [{ label: 'x' }] }), '"colId"'],
    ['a field linking to a missing screen', withMain({ fields: [{ ...field, refAddScreen: 'Nope' }] }), 'unknown screen "Nope"'],
    ['an unknown section type', withMain({ sections: [{ type: 'chart' }] }), '"type"'],
    ['a section linking to a missing screen', withMain({ sections: [{ ...timeline, editScreen: 'Nope' }] }), 'unknown screen "Nope"'],
    ['a timeline without addScreen', withMain({ sections: [{ ...timeline, addScreen: undefined }] }), '"addScreen"'],
    ['tasks stored in another table', withMain({ sections: [{ type: 'tasks', table: 'Other', col: 'T' }] }), 'own table, "Org"'],
  ])('rejects %s', (_label, config, message) => {
    expect(validateConfig(config)).toContain(message);
  });
});
