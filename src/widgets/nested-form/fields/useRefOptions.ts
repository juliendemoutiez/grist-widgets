import { useEffect, useState } from 'react';
import { useGrist } from '@lib';
import type { PickerOption } from '@lib';

/** Rows of a related table as picker options. null while they load. */
export function useRefOptions(table: string, labelCol: string, reloadKey: number): PickerOption[] | null {
  const { fetchTable } = useGrist();
  const request = `${table}/${labelCol}/${reloadKey}`;
  const [loaded, setLoaded] = useState<{ request: string; options: PickerOption[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTable(table)
      .then((columns) => columns.id.map((id: number, i: number) => ({
        value: String(id),
        label: String(columns[labelCol]?.[i] ?? ''),
      })))
      .catch((err) => {
        console.warn(`[useRefOptions] Could not fetch ${table}:`, err);
        return [];
      })
      .then((options) => { if (!cancelled) setLoaded({ request, options }); });
    return () => { cancelled = true; };
  }, [fetchTable, table, labelCol, request]);

  return loaded?.request === request ? loaded.options : null;
}
