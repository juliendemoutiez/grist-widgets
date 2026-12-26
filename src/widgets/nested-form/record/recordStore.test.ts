import { describe, expect, it, vi } from 'vitest';
import { createRecordStore, isSameValue } from './recordStore';
import type { Values } from './recordStore';

/** A table holding records 1 and 2, whose loads and writes can be held back or refused. */
function setup(initialFields?: Values) {
  const rows: Record<number, Values> = { 1: { City: 'Paris', Tags: ['L', 7] }, 2: { City: 'Lyon', Tags: null } };
  const access = {
    load: vi.fn(async (id: number): Promise<Values> => ({ ...rows[id] })),
    write: vi.fn(async (id: number, fields: Values) => { Object.assign(rows[id], fields); }),
    create: vi.fn(async (fields: Values) => { rows[3] = { ...fields }; return 3; }),
    onCreated: vi.fn(),
  };
  return { rows, access, store: createRecordStore(access, initialFields) };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}

describe('saving', () => {
  it('writes nothing when a field is left untouched', async () => {
    const { store, access } = setup();
    await store.open(1);
    await store.save(1, 'City');
    await store.saveAll(1);
    expect(access.write).not.toHaveBeenCalled();
  });

  it('writes nothing when the value was put back', async () => {
    const { store, access } = setup();
    await store.open(1);
    store.edit(1, 'City', 'Nice');
    store.edit(1, 'City', 'Paris');
    await store.save(1, 'City');
    expect(access.write).not.toHaveBeenCalled();
  });

  it('writes the edited column only', async () => {
    const { store, access } = setup();
    await store.open(1);
    store.edit(1, 'City', 'Nice');
    expect(await store.save(1, 'City')).toBe(true);
    expect(access.write.mock.calls).toEqual([[1, { City: 'Nice' }]]);
  });

  it('writes once when leaving the form while the field is being saved', async () => {
    const { store, access } = setup();
    await store.open(1);
    store.edit(1, 'City', 'Nice');
    await Promise.all([store.save(1, 'City'), store.saveAll(1)]);
    expect(access.write).toHaveBeenCalledTimes(1);
  });

  it('keeps a refused edit and saves it next time', async () => {
    const { store, access } = setup();
    await store.open(1);
    access.write.mockRejectedValueOnce(new Error('denied'));
    store.edit(1, 'City', 'Nice');
    expect(await store.save(1, 'City')).toBe(false);
    expect(store.getState().values.City).toBe('Nice');
    expect(await store.save(1, 'City')).toBe(true);
  });

  it('keeps what is typed while a save is on its way', async () => {
    const { store, access } = setup();
    await store.open(1);
    const gate = deferred<void>();
    access.write.mockImplementationOnce(() => gate.promise);
    store.edit(1, 'City', 'Nice');
    const saving = store.save(1, 'City');
    store.edit(1, 'City', 'Nantes');
    gate.resolve();
    await saving;
    expect(store.getState().values.City).toBe('Nantes');
    expect(store.isEdited(1, 'City')).toBe(true);
  });
});

describe('changes made elsewhere', () => {
  it('shows them, except over an unsaved edit', async () => {
    const { store, rows } = setup();
    await store.open(1);
    store.edit(1, 'City', 'Nice');
    rows[1] = { City: 'Lille', Tags: ['L', 8] };
    await store.refresh();
    expect(store.getState().values).toEqual({ City: 'Nice', Tags: ['L', 8] });
  });
});

describe('switching records', () => {
  it('shows the previous record until the next one is loaded', async () => {
    const { store, access } = setup();
    await store.open(1);
    const gate = deferred<Values>();
    access.load.mockImplementationOnce(() => gate.promise);
    const opening = store.open(2);
    expect(store.getState()).toMatchObject({ key: 1, values: { City: 'Paris' } });
    await store.refresh(); // must not cancel the opening
    gate.resolve({ City: 'Lyon' });
    await opening;
    expect(store.getState()).toMatchObject({ key: 2, values: { City: 'Lyon' } });
  });

  it('ignores a slow load once another record was selected', async () => {
    const { store, access } = setup();
    const gate = deferred<Values>();
    access.load.mockImplementationOnce(() => gate.promise);
    const slow = store.open(1);
    await store.open(2);
    gate.resolve({ City: 'Paris' });
    await slow;
    expect(store.getState().key).toBe(2);
  });

  it('sends a late change to the record it was made on', async () => {
    const { store, access } = setup();
    await store.open(1);
    await store.open(2);
    store.edit(1, 'City', 'Nice'); // e.g. an upload that has just ended
    await store.save(1, 'City');
    expect(access.write.mock.calls).toEqual([[1, { City: 'Nice' }]]);
    expect(store.getState().values.City).toBe('Lyon');
  });
});

describe('new record', () => {
  it('is not created until something is entered', async () => {
    const { store, access } = setup({ Parent: 9 });
    await store.open('new');
    store.edit('new', 'City', '');
    expect(await store.saveAll('new')).toBe(true);
    expect(access.create).not.toHaveBeenCalled();
  });

  it('is created once, with the initial values, then updated', async () => {
    const { store, access } = setup({ Parent: 9 });
    await store.open('new');
    store.edit('new', 'City', 'Nice');
    const creating = store.save('new', 'City');
    store.edit('new', 'Zip', '06000');
    await Promise.all([creating, store.save('new', 'Zip')]);
    expect(access.create.mock.calls).toEqual([[{ Parent: 9, City: 'Nice' }]]);
    expect(access.write.mock.calls).toEqual([[3, { Zip: '06000' }]]);
    expect(access.onCreated.mock.calls).toEqual([[3]]);
    expect(store.getState().key).toBe(3);
  });

  it('can be retried when the creation is refused', async () => {
    const { store, access } = setup();
    await store.open('new');
    access.create.mockRejectedValueOnce(new Error('denied'));
    store.edit('new', 'City', 'Nice');
    expect(await store.save('new', 'City')).toBe(false);
    expect(store.getState().values.City).toBe('Nice');
    expect(await store.save('new', 'City')).toBe(true);
  });
});

describe('addReference', () => {
  it('extends the list Grist holds now, even after switching records', async () => {
    const { store, rows } = setup();
    await store.open(1);
    await store.open(2);
    rows[1].Tags = ['L', 7, 8];
    await store.addReference(1, 'Tags', 9, true);
    expect(rows[1].Tags).toEqual(['L', 7, 8, 9]);
    expect(rows[2].Tags).toBeNull();
  });

  it('sets a single reference', async () => {
    const { store, rows } = setup();
    await store.open(2);
    await store.addReference(2, 'Owner', 9, false);
    expect(rows[2].Owner).toBe(9);
  });
});

describe('isSameValue', () => {
  it('tells 0 from an empty cell', () => {
    expect(isSameValue(0, null)).toBe(false);
    expect(isSameValue('', null)).toBe(true);
    expect(isSameValue(['L'], null)).toBe(true);
    expect(isSameValue(['L', 1], ['L', 1])).toBe(true);
  });
});
