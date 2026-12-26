import { useMemo, useState } from 'react';
import { useGrist } from '@lib';
import type { ColumnMeta } from '@lib';

type ColumnMetaMap = Record<string, ColumnMeta>;

const PALETTE = [
  { fillColor: '#fecdd3', textColor: '#9f1239' },
  { fillColor: '#fed7aa', textColor: '#9a3412' },
  { fillColor: '#fef08a', textColor: '#854d0e' },
  { fillColor: '#bbf7d0', textColor: '#14532d' },
  { fillColor: '#bfdbfe', textColor: '#1e3a8a' },
  { fillColor: '#ddd6fe', textColor: '#4c1d95' },
  { fillColor: '#fbcfe8', textColor: '#9d174d' },
  { fillColor: '#a5f3fc', textColor: '#164e63' },
  { fillColor: '#d9f99d', textColor: '#3f6212' },
  { fillColor: '#fde68a', textColor: '#92400e' },
];

/**
 * Creates choices in Choice columns. Column metadata is read once, so the returned `columnMeta`
 * includes the created choices: they show up at once, and creating another one keeps them.
 */
export function useCreateChoice(table: string, columnMeta: ColumnMetaMap | null) {
  const { updateColumnWidgetOptions } = useGrist();
  const [written, setWritten] = useState<ColumnMetaMap>({});
  const merged = useMemo(() => ({ ...columnMeta, ...written }), [columnMeta, written]);

  const createChoice = async (colId: string, label: string) => {
    const meta = merged[colId];
    if (!meta) return;
    const options = meta.widgetOptions ?? {};
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    const widgetOptions = {
      ...options,
      choices: [...(options.choices ?? []), label],
      choiceOptions: { ...options.choiceOptions, [label]: color },
    };
    setWritten((prev) => ({ ...prev, [colId]: { ...meta, widgetOptions } }));
    await updateColumnWidgetOptions(table, colId, widgetOptions);
  };

  return { columnMeta: merged, createChoice };
}
