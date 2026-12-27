import { useEffect, useState } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { fetchColumnMeta, useGrist } from '@lib';
import type { ColumnMeta } from '@lib';
import { PROJET_COL, SUPPRIME_COL } from '../constants';

export interface ProjectColor { fill: string; text: string }
export type ProjectColors = Map<string, ProjectColor>;

function readProjectColors(meta: Record<string, ColumnMeta>): ProjectColors {
  const colors: ProjectColors = new Map();
  for (const [name, style] of Object.entries(meta[PROJET_COL]?.widgetOptions?.choiceOptions ?? {})) {
    if (style.fillColor) colors.set(name, { fill: style.fillColor, text: style.textColor ?? '#000000' });
  }
  return colors;
}

/** Tasks that are not deleted, with all their columns, and the colours of the projects. */
export function useTodoData() {
  const { dataVersion, fetchTable, fetchCurrentTable, getLinkedTableId } = useGrist();
  const [records, setRecords] = useState<RowRecord[]>([]);
  const [projectColors, setProjectColors] = useState<ProjectColors>(new Map());
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (dataVersion === 0) return; // Grist has not sent anything yet
    let cancelled = false;

    fetchCurrentTable()
      .then((rows) => {
        if (cancelled) return;
        setRecords(rows.filter((r) => !r[SUPPRIME_COL]));
        setStatus('ready');
      })
      .catch((err) => {
        console.error('[Todo] could not load the tasks:', err);
        // Tasks already on screen stay there: the next change loads them again.
        if (!cancelled) setStatus((prev) => (prev === 'ready' ? prev : 'error'));
      });

    getLinkedTableId()
      .then((tableId) => fetchColumnMeta(fetchTable, tableId))
      .then((meta) => { if (!cancelled) setProjectColors(readProjectColors(meta)); })
      .catch((err) => console.warn('[Todo] could not load the project colours:', err));

    return () => { cancelled = true; };
  }, [dataVersion, fetchTable, fetchCurrentTable, getLinkedTableId]);

  return { records, projectColors, status };
}
