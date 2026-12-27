import { useState } from 'react';
import type { DragEvent } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { filterKey } from '../tasks/taskList';
import type { TaskFilter } from '../tasks/taskList';

interface DropActions {
  /** Place a task in `list` before `beforeId`, or last when null. */
  onPlace: (id: number, beforeId: number | null, list: RowRecord[]) => void;
  /** Move a task to a section or project. */
  onMove: (id: number, target: TaskFilter) => void;
}

const isInTopHalf = (e: DragEvent) => {
  const rect = e.currentTarget.getBoundingClientRect();
  return e.clientY < rect.top + rect.height / 2;
};

/** Drag and drop of a task, within the list to reorder it or onto the navigation to move it. */
export function useTaskDrag({ onPlace, onMove }: DropActions) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  /** Where the task would land: before a row of the list, or on a navigation entry. */
  const [dropBeforeId, setDropBeforeId] = useState<number | 'end' | null>(null);
  const [navTargetKey, setNavTargetKey] = useState<string | null>(null);

  const clear = () => { setDraggingId(null); setDropBeforeId(null); setNavTargetKey(null); };

  return {
    draggingId,
    dropBeforeId,
    navTargetKey,

    onDragStart: (e: DragEvent, id: number) => {
      e.dataTransfer.effectAllowed = 'move';
      setDraggingId(id);
    },
    onDragEnd: clear,

    onDragOverTask: (e: DragEvent, index: number, list: RowRecord[]) => {
      if (draggingId === null) return;
      e.preventDefault();
      setNavTargetKey(null);
      if (list[index].id === draggingId) return;
      setDropBeforeId(isInTopHalf(e) ? list[index].id : list[index + 1]?.id ?? 'end');
    },
    onDropInList: (e: DragEvent, list: RowRecord[]) => {
      e.preventDefault();
      if (draggingId !== null && dropBeforeId !== null) {
        onPlace(draggingId, dropBeforeId === 'end' ? null : dropBeforeId, list);
      }
      clear();
    },

    onDragOverNav: (e: DragEvent, target: TaskFilter) => {
      if (draggingId === null) return;
      e.preventDefault();
      setNavTargetKey(filterKey(target));
      setDropBeforeId(null);
    },
    onDragLeaveNav: () => setNavTargetKey(null),
    onDropOnNav: (e: DragEvent, target: TaskFilter) => {
      e.preventDefault();
      if (draggingId !== null) onMove(draggingId, target);
      clear();
    },
  };
}

export type TaskDrag = ReturnType<typeof useTaskDrag>;
