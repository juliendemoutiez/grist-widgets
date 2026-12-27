import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { RowRecord, RecordUpdate, FetchedTable } from 'grist-plugin-api';
import { WriteErrorNotice } from '../components/WriteErrorNotice/WriteErrorNotice';

// Access the global `grist` object injected by the <script> tag.
// The npm package is just a shim — the real API comes from the script.
const grist = (window as unknown as { grist?: typeof import('grist-plugin-api').default }).grist;

interface WriteOptions {
  /** Do not tell the user when the write fails — for incidental state, not for their data. */
  silent?: boolean;
}

/** Every write below rejects on failure, after GristProvider has told the user about it. */
interface GristContextValue {
  /** The currently selected row in the widget's linked table. */
  record: RowRecord | null;
  /** All rows visible in the widget's linked table. */
  allRecords: RowRecord[];
  /** Whether grist.ready() has been called and first record received. */
  isReady: boolean;
  /** Increments whenever Grist notifies of a data change — use as a useEffect dependency to re-fetch. */
  dataVersion: number;
  /** The saved widget options (null until Grist fires onOptions for the first time). */
  widgetOptions: Record<string, unknown> | null;
  /** Whether Grist has sent the options: tells "not received yet" from "none saved". */
  optionsLoaded: boolean;
  /** Persist widget options to the Grist document. */
  saveWidgetOptions: (opts: Record<string, unknown>) => Promise<void>;
  /** True when Grist has triggered the "configure widget" action. */
  isConfiguringWidget: boolean;
  /** Call to exit configuration mode. */
  setIsConfiguringWidget: (value: boolean) => void;
  /** Update fields on the currently selected record. */
  updateCurrentRecord: (fields: Record<string, unknown>) => Promise<void>;
  /** Update a record in the widget's linked table. Triggers cross-widget notifications. */
  updateLinkedRecord: (id: number, fields: Record<string, unknown>, options?: WriteOptions) => Promise<void>;
  /** Update several records of the linked table in one action (all or nothing). All must set the same fields. */
  updateLinkedRecords: (updates: RecordUpdate[]) => Promise<void>;
  /** Create a new record in the widget's linked table, returns the new row id. */
  createLinkedRecord: (fields: Record<string, unknown>) => Promise<number>;
  /** Delete a record from the widget's linked table. */
  deleteLinkedRecord: (id: number) => Promise<void>;
  /** Fetch all rows from a table (column-oriented). */
  fetchTable: (tableId: string) => Promise<FetchedTable>;
  /**
   * Fetch one row of the widget's linked table with raw values, as fetchTable returns them
   * (RefList as ['L', ...], dates in seconds) — without transferring the whole table.
   */
  fetchLinkedRow: (rowId: number) => Promise<RowRecord>;
  /** Create a new record in a table, returns the new row id. */
  createRecord: (tableId: string, fields: Record<string, unknown>) => Promise<number>;
  /** Update a record in any table. */
  updateRecord: (tableId: string, id: number, fields: Record<string, unknown>) => Promise<void>;
  /** Delete a record from a table. */
  deleteRecord: (tableId: string, id: number) => Promise<void>;
  /** Update a column's widgetOptions (e.g. to add a new choice). */
  updateColumnWidgetOptions: (tableId: string, colId: string, options: unknown) => Promise<void>;
  /** Move the Grist cursor to a specific row. */
  setCursorPos: (rowId: number) => Promise<void>;
  /** Notify linked widgets of the selected row (allowSelectBy). */
  setSelectedRows: (rowIds: number[]) => Promise<void>;
  /**
   * Fetch ALL rows with ALL columns from the widget's linked table,
   * regardless of column visibility in the Grist section.
   * Use this when onRecord/allRecords may be missing hidden columns.
   */
  fetchCurrentTable: () => Promise<RowRecord[]>;
  /** Id of the widget's linked table. */
  getLinkedTableId: () => Promise<string>;
  /** Upload files to the document's attachments, returns their ids (to store in an Attachments cell). */
  uploadAttachments: (files: File[]) => Promise<number[]>;
  /** Fetch file name and size of attachments, keyed by id. Unknown ids are left out. */
  fetchAttachmentsMeta: (ids: number[]) => Promise<Record<number, AttachmentMeta>>;
  /** Download URL of an attachment, signed with a short-lived access token. */
  getAttachmentUrl: (id: number) => Promise<string>;
}

export interface AttachmentMeta {
  fileName: string;
  fileSize: number;
}

const GristContext = createContext<GristContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components -- hook and provider belong together
export function useGrist() {
  const ctx = useContext(GristContext);
  if (!ctx) throw new Error('useGrist must be used within GristProvider');
  return ctx;
}

const TABLE_CACHE_TTL_MS = 30_000;

interface CacheEntry {
  data: FetchedTable;
  fetchedAt: number;
}

export function GristProvider({ children, allowSelectBy }: { children: ReactNode; allowSelectBy?: boolean }) {
  const [record, setRecord] = useState<RowRecord | null>(null);
  const [allRecords, setAllRecords] = useState<RowRecord[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [widgetOptions, setWidgetOptions] = useState<Record<string, unknown> | null>(null);
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [isConfiguringWidget, setIsConfiguringWidget] = useState(false);
  const initRef = useRef(false);
  const tableCache = useRef(new Map<string, CacheEntry>());

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    console.log('GristProvider init — grist global:', grist);
    if (!grist) {
      console.warn('Grist API not available — running outside Grist?');
      setOptionsLoaded(true);
      return;
    }

    console.log('Calling grist.ready()');
    grist.ready({ requiredAccess: 'full', allowSelectBy, onEditOptions: () => setIsConfiguringWidget(true) });
    grist.onOptions((opts) => {
      setWidgetOptions((opts as Record<string, unknown> | null) ?? null);
      setOptionsLoaded(true);
    });
    grist.onRecord((data) => {
      // Flag broken numbers by column name only: records can hold personal data.
      for (const [k, v] of Object.entries(data)) {
        if (typeof v === 'number' && (isNaN(v) || !isFinite(v))) {
          console.warn(`[onRecord] column "${k}" has numeric anomaly:`, v);
        }
      }
      tableCache.current.clear();
      setRecord(data);
      setIsReady(true);
    });
    // The cursor lands on the "new" row when the linked table has no row for the selected
    // parent: Grist then calls onNewRecord, never onRecord, so the previous record must be
    // dropped here or it stays displayed.
    grist.onNewRecord(() => {
      tableCache.current.clear();
      setRecord(null);
      setIsReady(true);
    });
    grist.onRecords((records) => {
      tableCache.current.clear();
      const recs = records ?? [];
      setAllRecords(recs);
      setDataVersion((v) => v + 1);
      if (recs.length === 0) setRecord(null);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- grist.ready() must run only once

  const [writeFailed, setWriteFailed] = useState(false);
  const guardWrite = useCallback(async <T,>(write: () => Promise<T>, { silent }: WriteOptions = {}): Promise<T> => {
    try {
      return await write();
    } catch (err) {
      console.error('[Grist] write failed:', err);
      if (!silent) setWriteFailed(true);
      throw err;
    }
  }, []);

  const updateCurrentRecord = useCallback((fields: Record<string, unknown>) => guardWrite(async () => {
    if (!grist || !record) return;
    const table = await grist.getTable();
    await table.update({ id: record.id, fields });
    tableCache.current.clear();
  }), [guardWrite, record]);

  const createLinkedRecord = useCallback((fields: Record<string, unknown>) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable();
    const result = await table.create({ fields });
    tableCache.current.clear();
    return typeof result === 'object' && result !== null ? (result as { id: number }).id : result as number;
  }), [guardWrite]);

  const deleteLinkedRecord = useCallback((id: number) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable();
    await table.destroy(id);
    tableCache.current.clear();
  }), [guardWrite]);

  const updateLinkedRecord = useCallback((id: number, fields: Record<string, unknown>, options?: WriteOptions) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable();
    await table.update({ id, fields });
    tableCache.current.clear();
  }, options), [guardWrite]);

  const updateLinkedRecords = useCallback((updates: RecordUpdate[]) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    if (updates.length === 0) return;
    const table = await grist.getTable();
    await table.update(updates);
    tableCache.current.clear();
  }), [guardWrite]);

  const fetchTable = useCallback(async (tableId: string) => {
    if (!grist) throw new Error('Grist API not available');
    const cached = tableCache.current.get(tableId);
    if (cached && Date.now() - cached.fetchedAt < TABLE_CACHE_TTL_MS) {
      return cached.data;
    }
    const data = await grist.docApi.fetchTable(tableId);
    tableCache.current.set(tableId, { data, fetchedAt: Date.now() });
    return data;
  }, []);

  const fetchLinkedRow = useCallback(async (rowId: number) => {
    if (!grist) throw new Error('Grist API not available');
    // expandRefs defaults to true, which replaces Ref values with their display label, and
    // the default cellFormat re-encodes a Ref id as ['R', table, id]: the form needs the bare
    // row id, as stored, to select the option and to save it back.
    return grist.fetchSelectedRecord(rowId, {
      keepEncoded: true, includeColumns: 'all', expandRefs: false, cellFormat: 'normal',
    });
  }, []);

  const createRecord = useCallback((tableId: string, fields: Record<string, unknown>) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable(tableId);
    const newId = await table.create({ fields });
    tableCache.current.delete(tableId);
    return typeof newId === 'object' && newId !== null ? (newId as { id: number }).id : newId as number;
  }), [guardWrite]);

  const updateRecord = useCallback((tableId: string, id: number, fields: Record<string, unknown>) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable(tableId);
    await table.update({ id, fields });
    tableCache.current.delete(tableId);
  }), [guardWrite]);

  const deleteRecord = useCallback((tableId: string, id: number) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    await grist.docApi.applyUserActions([['RemoveRecord', tableId, id]]);
    tableCache.current.delete(tableId);
  }), [guardWrite]);

  const updateColumnWidgetOptions = useCallback((tableId: string, colId: string, options: unknown) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    await grist.docApi.applyUserActions([
      ['ModifyColumn', tableId, colId, { widgetOptions: JSON.stringify(options) }],
    ]);
    tableCache.current.delete('_grist_Tables_column');
    setDataVersion((v) => v + 1);
  }), [guardWrite]);

  const setCursorPos = useCallback(async (rowId: number) => {
    if (!grist) throw new Error('Grist API not available');
    await grist.setCursorPos({ rowId });
  }, []);

  const setSelectedRows = useCallback(async (rowIds: number[]) => {
    if (!grist) throw new Error('Grist API not available');
    await grist.setSelectedRows(rowIds);
  }, []);

  const saveWidgetOptions = useCallback((opts: Record<string, unknown>) => guardWrite(async () => {
    if (!grist) throw new Error('Grist API not available');
    await grist.setOptions(opts);
  }), [guardWrite]);

  const getLinkedTableId = useCallback(async () => {
    if (!grist) throw new Error('Grist API not available');
    const table = await grist.getTable();
    return table.getTableId();
  }, []);

  const fetchCurrentTable = useCallback(async (): Promise<RowRecord[]> => {
    if (!grist) throw new Error('Grist API not available');
    const tableId = await getLinkedTableId();
    const fetched = await grist.docApi.fetchTable(tableId);
    const ids = fetched.id as number[];
    return ids.map((id, i) => {
      const row: RowRecord = { id };
      for (const [col, values] of Object.entries(fetched)) {
        if (col !== 'id') row[col] = (values as unknown[])[i];
      }
      return row;
    });
  }, [getLinkedTableId]);

  // Attachments go through the document REST API, which needs an access token.
  // Tokens are short-lived: reuse one until shortly before it expires.
  const tokenRef = useRef<{ token: string; baseUrl: string; expiresAt: number } | null>(null);
  const getToken = useCallback(async () => {
    if (!grist) throw new Error('Grist API not available');
    const cached = tokenRef.current;
    if (cached && Date.now() < cached.expiresAt) return cached;
    const { token, baseUrl, ttlMsecs } = await grist.docApi.getAccessToken({ readOnly: false });
    const fresh = { token, baseUrl, expiresAt: Date.now() + Math.max((ttlMsecs ?? 0) - 60_000, 0) };
    tokenRef.current = fresh;
    return fresh;
  }, []);

  const uploadAttachments = useCallback(async (files: File[]) => {
    const { token, baseUrl } = await getToken();
    const body = new FormData();
    for (const file of files) body.append('upload', file, file.name);
    // Grist rejects a POST without this header (CSRF protection) with a 401, which the
    // browser then reports as a CORS error since the error response has no CORS headers.
    const res = await fetch(`${baseUrl}/attachments?auth=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      body,
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
    return (await res.json()) as number[];
  }, [getToken]);

  const fetchAttachmentsMeta = useCallback(async (ids: number[]) => {
    const { token, baseUrl } = await getToken();
    const entries = await Promise.all(ids.map(async (id) => {
      try {
        const res = await fetch(`${baseUrl}/attachments/${id}?auth=${encodeURIComponent(token)}`);
        if (!res.ok) return null;
        const meta = await res.json() as AttachmentMeta;
        return [id, { fileName: meta.fileName, fileSize: meta.fileSize }] as const;
      } catch {
        return null;
      }
    }));
    return Object.fromEntries(entries.filter((e) => e !== null)) as Record<number, AttachmentMeta>;
  }, [getToken]);

  const getAttachmentUrl = useCallback(async (id: number) => {
    const { token, baseUrl } = await getToken();
    return `${baseUrl}/attachments/${id}/download?auth=${encodeURIComponent(token)}`;
  }, [getToken]);

  const contextValue = useMemo(() => ({
    record, allRecords, isReady, dataVersion, widgetOptions, optionsLoaded, saveWidgetOptions,
    isConfiguringWidget, setIsConfiguringWidget,
    updateCurrentRecord, updateLinkedRecord, updateLinkedRecords, createLinkedRecord, deleteLinkedRecord,
    fetchTable, fetchLinkedRow, createRecord, updateRecord, deleteRecord, updateColumnWidgetOptions,
    setCursorPos, setSelectedRows, fetchCurrentTable, getLinkedTableId,
    uploadAttachments, fetchAttachmentsMeta, getAttachmentUrl,
  }), [record, allRecords, isReady, dataVersion, widgetOptions, optionsLoaded, saveWidgetOptions,
    isConfiguringWidget, updateCurrentRecord, updateLinkedRecord, updateLinkedRecords, createLinkedRecord,
    deleteLinkedRecord, fetchTable, fetchLinkedRow, createRecord, updateRecord, deleteRecord,
    updateColumnWidgetOptions, setCursorPos, setSelectedRows, fetchCurrentTable, getLinkedTableId,
    uploadAttachments, fetchAttachmentsMeta, getAttachmentUrl]);

  return (
    <GristContext.Provider value={contextValue}>
      {children}
      {writeFailed && <WriteErrorNotice onClose={() => setWriteFailed(false)} />}
    </GristContext.Provider>
  );
}
