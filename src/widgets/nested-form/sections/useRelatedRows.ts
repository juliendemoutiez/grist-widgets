import { useCallback, useEffect, useRef, useState } from 'react';
import { useColumnMeta, useGrist, useNavigation } from '@lib';
import type { ListConfig, TimelineConfig } from '../config/types';
import { selectRelatedRows } from './relatedRows';
import type { RelatedRow } from './relatedRows';

/** Rows of another table pointing to the form's record, for the list and timeline sections. */
export function useRelatedRows({ table, filterCol, refType }: ListConfig | TimelineConfig, recordId: number) {
  const { fetchTable } = useGrist();
  const { stack } = useNavigation();
  const columnMeta = useColumnMeta(table);
  const [loaded, setLoaded] = useState<{ recordId: number; rows: RelatedRow[]; failed: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // Reload when a sub-form closes: a row may have been edited or created there
  const depth = useRef(stack.length);
  useEffect(() => {
    if (stack.length < depth.current) reload();
    depth.current = stack.length;
  }, [stack.length, reload]);

  useEffect(() => {
    let cancelled = false;
    fetchTable(table)
      .then((columns) => ({ recordId, rows: selectRelatedRows(columns, filterCol, recordId), failed: false }))
      .catch((err) => {
        console.warn(`[useRelatedRows] Could not read ${table}:`, err);
        return { recordId, rows: [], failed: true };
      })
      .then((result) => { if (!cancelled) setLoaded(result); });
    return () => { cancelled = true; };
  }, [fetchTable, table, filterCol, recordId, reloadKey]);

  // The config may be out of date: the column type decides, when it can be read
  const isRefList = columnMeta?.[filterCol]?.type.startsWith('RefList:') ?? refType === 'RefList';

  return {
    /** null while they load. */
    rows: loaded?.recordId === recordId ? loaded.rows : null,
    failed: loaded?.recordId === recordId && loaded.failed,
    columnMeta,
    /** Values linking a new row to the form's record. */
    linkFields: { [filterCol]: isRefList ? ['L', recordId] : recordId },
    reload,
  };
}
