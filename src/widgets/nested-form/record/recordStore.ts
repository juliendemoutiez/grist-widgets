/** A row id, or 'new' for a record that is created once the user has entered something. */
export type RecordKey = number | 'new';
export type Values = Record<string, unknown>;

/** Access to the table that holds the record. Every write reports its own failure to the user. */
export interface RecordAccess {
  load: (id: number) => Promise<Values>;
  write: (id: number, fields: Values) => Promise<void>;
  create: (fields: Values) => Promise<number>;
  /** Called once a 'new' record exists. */
  onCreated?: (id: number) => void;
}

export interface RecordState {
  /** Record on screen. During a switch it stays the previous one until the next is loaded. */
  key: RecordKey | null;
  /** Values held by Grist, with unsaved edits on top. */
  values: Values;
  loadFailed: boolean;
}

const isEmpty = (v: unknown) =>
  v == null || v === '' || (Array.isArray(v) && v.length === 1 && v[0] === 'L');

/** Whether two cell values are the same to the user. 0 is a value, not an empty cell. */
export function isSameValue(a: unknown, b: unknown): boolean {
  return a === b || (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);
}

/**
 * State of a form's record. One rule: only what the user changed is saved, to the record they
 * changed it on. Edits are kept per record, so a late callback (upload, choice creation) can
 * never reach the record selected since then.
 */
export function createRecordStore(access: RecordAccess, initialFields: Values = {}) {
  const drafts = new Map<RecordKey, Map<string, unknown>>();
  /** Writes on their way, by record and column. */
  const inFlight = new Map<string, { value: unknown; done: Promise<boolean> }>();
  const listeners = new Set<() => void>();

  let target: RecordKey | null = null;
  let shown: { key: RecordKey | null; values: Values; loadFailed: boolean } = { key: null, values: {}, loadFailed: false };
  let state: RecordState = shown;
  let loadCount = 0;
  let creation: Promise<number> | null = null;
  let createdId: number | null = null;

  const emit = () => {
    const edits = shown.key === null ? undefined : drafts.get(shown.key);
    state = edits?.size ? { ...shown, values: { ...shown.values, ...Object.fromEntries(edits) } } : shown;
    listeners.forEach((notify) => notify());
  };

  /** Callbacks bound to 'new' keep working once the record exists. */
  const resolve = (key: RecordKey): RecordKey => (key === 'new' && createdId !== null ? createdId : key);

  const load = async (id: number) => {
    const count = ++loadCount;
    try {
      const values = await access.load(id);
      if (count !== loadCount) return;
      shown = { key: id, values, loadFailed: false };
    } catch (err) {
      console.warn('[RecordStore] load failed:', err);
      if (count !== loadCount) return;
      // A failed refresh keeps what is on screen
      if (shown.key !== id) shown = { key: id, values: {}, loadFailed: true };
    }
    emit();
  };

  const open = async (key: RecordKey | null) => {
    target = key;
    if (typeof key === 'number') return load(key);
    loadCount++;
    shown = { key, values: key === 'new' ? initialFields : {}, loadFailed: false };
    emit();
  };

  /** Read the record again: another user, a formula or a linked record may have changed it. */
  const refresh = async () => {
    // While another record is being opened, a refresh would cancel it
    if (typeof shown.key === 'number' && shown.key === target) await load(shown.key);
  };

  const edit = (key: RecordKey, colId: string, value: unknown) => {
    const id = resolve(key);
    const edits = drafts.get(id) ?? new Map<string, unknown>();
    edits.set(colId, value);
    drafts.set(id, edits);
    emit();
  };

  const discard = (key: RecordKey, colId: string) => {
    drafts.get(resolve(key))?.delete(colId);
    emit();
  };

  /** Forget the edits that were saved, except those changed again meanwhile. */
  const settle = (id: RecordKey, saved: Values) => {
    const edits = drafts.get(id);
    if (!edits) return;
    for (const [colId, value] of Object.entries(saved)) {
      if (edits.get(colId) === value) edits.delete(colId);
    }
  };

  const write = async (id: number, colId: string, value: unknown): Promise<boolean> => {
    try {
      await access.write(id, { [colId]: value });
    } catch {
      return false; // the edit stays, to be saved again on the next blur
    }
    settle(id, { [colId]: value });
    if (shown.key === id) shown = { ...shown, values: { ...shown.values, [colId]: value } };
    emit();
    void refresh();
    return true;
  };

  const create = async (): Promise<boolean> => {
    if (creation) {
      // Fields left while the record is being created are saved right after
      try { return await saveAll(await creation); } catch { return false; }
    }
    const fields = Object.fromEntries(drafts.get('new') ?? []);
    if (Object.entries(fields).every(([colId, v]) => isSameValue(v, initialFields[colId]))) return true;

    creation = access.create({ ...initialFields, ...fields });
    let id: number;
    try {
      id = await creation;
    } catch {
      creation = null;
      return false;
    }
    createdId = id;
    settle('new', fields);
    drafts.set(id, drafts.get('new') ?? new Map());
    drafts.delete('new');
    if (shown.key === 'new') {
      target = id;
      shown = { key: id, values: { ...shown.values, ...fields }, loadFailed: false };
    }
    emit();
    access.onCreated?.(id);
    void refresh();
    return true;
  };

  /** Save one column if it was edited. Resolves to false when Grist refused. */
  const save = async (key: RecordKey, colId: string): Promise<boolean> => {
    const id = resolve(key);
    if (id === 'new') return create();
    const edits = drafts.get(id);
    if (!edits?.has(colId)) return true;
    const value = edits.get(colId);

    const flight = `${id}:${colId}`;
    const pending = inFlight.get(flight);
    if (pending && pending.value === value) return pending.done;
    if (!pending && shown.key === id && isSameValue(value, shown.values[colId])) {
      discard(id, colId);
      return true;
    }
    const done = write(id, colId, value);
    inFlight.set(flight, { value, done });
    const ok = await done;
    if (inFlight.get(flight)?.done === done) inFlight.delete(flight);
    return ok;
  };

  /** Save everything edited on a record. */
  const saveAll = async (key: RecordKey): Promise<boolean> => {
    const id = resolve(key);
    if (id === 'new') return create();
    const results = await Promise.all([...(drafts.get(id)?.keys() ?? [])].map((colId) => save(id, colId)));
    return results.every(Boolean);
  };

  /** Point a Ref column to a record, or add it to a RefList, starting from what Grist holds now. */
  const addReference = async (key: RecordKey, colId: string, refId: number, isList: boolean): Promise<boolean> => {
    const id = resolve(key);
    let value: unknown = refId;
    if (isList) {
      let current = drafts.get(id)?.get(colId);
      if (current === undefined) {
        try {
          current = (id === 'new' ? initialFields : await access.load(id))[colId];
        } catch (err) {
          console.warn('[RecordStore] could not read the list to extend:', err);
          return false;
        }
      }
      const ids = Array.isArray(current) && current[0] === 'L' ? current.slice(1) : [];
      value = ['L', ...ids.filter((i) => i !== refId), refId];
    }
    edit(id, colId, value);
    return save(id, colId);
  };

  return {
    subscribe: (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; },
    getState: () => state,
    isEdited: (key: RecordKey, colId: string) => drafts.get(resolve(key))?.has(colId) ?? false,
    open, refresh, edit, discard, save, saveAll, addReference,
  };
}
