import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useGrist } from '@lib';
import { createRecordStore } from './recordStore';
import type { RecordAccess, RecordKey, Values } from './recordStore';

interface UseRecordOptions {
  table: string;
  /** Whether the record is a row of the widget's own table, as opposed to a sub-form's. */
  isLinked: boolean;
  /** Record to show, null for none. */
  recordKey: RecordKey | null;
  /** Values of a new record, shown in the form before it exists. */
  initialFields?: Values;
  /** Values given to a new record when the user leaves them out. */
  defaults: Values;
  onCreated?: (id: number) => void;
}

/** Clean up a raw cell value. */
function sanitize(value: unknown): unknown {
  if (typeof value === 'number' && isNaN(value)) return null;
  // Encoded Ref ['R', table, id], should a Grist version ignore cellFormat: 'normal'
  if (Array.isArray(value) && value[0] === 'R') return value[2] ?? null;
  return value ?? null;
}

/** Loads, edits and saves the record behind a form. See createRecordStore for the rules. */
export function useRecord({ table, isLinked, recordKey, initialFields, defaults, onCreated }: UseRecordOptions) {
  const { dataVersion, fetchTable, fetchLinkedRow, createRecord, updateRecord, updateLinkedRecord } = useGrist();

  const access: RecordAccess = {
    load: async (id) => {
      if (isLinked) {
        const row = await fetchLinkedRow(id);
        return Object.fromEntries(Object.entries(row).map(([colId, v]) => [colId, sanitize(v)]));
      }
      const columns = await fetchTable(table);
      const index = columns.id.indexOf(id);
      if (index === -1) throw new Error(`No row ${id} in ${table}`);
      return Object.fromEntries(Object.entries(columns).map(([colId, cells]) => [colId, sanitize(cells[index])]));
    },
    write: (id, fields) => (isLinked ? updateLinkedRecord(id, fields) : updateRecord(table, id, fields)),
    create: (fields) => createRecord(table, { ...defaults, ...fields }),
    onCreated,
  };
  const accessRef = useRef(access);
  useEffect(() => { accessRef.current = access; });

  const [store] = useState(() => createRecordStore({
    load:      (id) => accessRef.current.load(id),
    write:     (id, fields) => accessRef.current.write(id, fields),
    create:    (fields) => accessRef.current.create(fields),
    onCreated: (id) => accessRef.current.onCreated?.(id),
  }, initialFields));

  useEffect(() => { void store.open(recordKey); }, [store, recordKey]);
  // Grist only notifies changes of the widget's own table
  useEffect(() => { if (isLinked) void store.refresh(); }, [store, isLinked, dataVersion]);

  return { store, state: useSyncExternalStore(store.subscribe, store.getState) };
}
