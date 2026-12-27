import { useEffect, useState } from 'react';
import { useGrist } from '../contexts/GristContext';

export interface ColumnMeta {
  colId: string;
  type: string;
  widgetOptions: {
    choices?: string[];
    choiceOptions?: Record<string, { fillColor?: string; textColor?: string }>;
    [key: string]: unknown;
  } | null;
}

/**
 * Mirror table holding `type` + `widgetOptions` per column, readable by users
 * whose access rules deny them the `_grist_*` metadata tables. Grist refuses
 * access rules on metadata tables ("Invalid tables in rules"), so a document
 * with a doc-wide deny leaves restricted users no way to read column types —
 * without which every field falls back to Text and renders raw (dates as epoch
 * numbers, references as row ids). Regenerate it whenever a column type changes.
 */
const FALLBACK_TABLE = 'WIDGET_COLUMN_META';

function parseWidgetOptions(raw: string | undefined): ColumnMeta['widgetOptions'] {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    // ignore malformed JSON
    return null;
  }
}

type FetchTable = (tableId: string) => Promise<Record<string, unknown[]>>;

/** Metadata of the columns whose row satisfies `belongs`. */
function buildMap(
  columns: { colIds: unknown[]; types: unknown[]; widgetOptions: unknown[] },
  belongs: (index: number) => boolean,
): Record<string, ColumnMeta> {
  const map: Record<string, ColumnMeta> = {};
  columns.colIds.forEach((colId, i) => {
    if (!belongs(i)) return;
    map[colId as string] = {
      colId: colId as string,
      type: columns.types[i] as string,
      widgetOptions: parseWidgetOptions(columns.widgetOptions[i] as string | undefined),
    };
  });
  return map;
}

async function readFromGrist(fetchTable: FetchTable, tableId: string) {
  const [cols, tables] = await Promise.all([fetchTable('_grist_Tables_column'), fetchTable('_grist_Tables')]);
  const tableIdx = tables.tableId.indexOf(tableId);
  if (tableIdx === -1) console.warn(`[useColumnMeta] Table "${tableId}" not found`);
  const parentId = tables.id[tableIdx];
  return buildMap(
    { colIds: cols.colId, types: cols.type, widgetOptions: cols.widgetOptions },
    (i) => tableIdx !== -1 && cols.parentId[i] === parentId,
  );
}

async function readFromMirror(fetchTable: FetchTable, tableId: string) {
  const mirror = await fetchTable(FALLBACK_TABLE);
  const map = buildMap(
    { colIds: mirror.Col_id, types: mirror.Type, widgetOptions: mirror.Widget_options },
    (i) => mirror.Table_id[i] === tableId,
  );
  if (Object.keys(map).length === 0) console.warn(`[useColumnMeta] ${FALLBACK_TABLE} has no rows for "${tableId}"`);
  return map;
}

/**
 * Column metadata of a table, keyed by column id. Empty when neither Grist's metadata nor the
 * mirror table can be read.
 */
export function fetchColumnMeta(fetchTable: FetchTable, tableId: string): Promise<Record<string, ColumnMeta>> {
  return readFromGrist(fetchTable, tableId)
    .catch((err) => {
      console.warn('[useColumnMeta] Metadata tables unavailable, reading the mirror:', err);
      return readFromMirror(fetchTable, tableId);
    })
    .catch((err): Record<string, ColumnMeta> => {
      console.warn(`[useColumnMeta] ${FALLBACK_TABLE} unavailable too:`, err);
      return {};
    });
}

/** Column metadata of a table, null while it loads. See fetchColumnMeta. */
export function useColumnMeta(tableId: string): Record<string, ColumnMeta> | null {
  const { fetchTable } = useGrist();
  const [metaMap, setMetaMap] = useState<Record<string, ColumnMeta> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchColumnMeta(fetchTable, tableId).then((map) => { if (!cancelled) setMetaMap(map); });
    return () => { cancelled = true; };
  }, [fetchTable, tableId]);

  return metaMap;
}
