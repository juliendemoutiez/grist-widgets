import { useState } from 'react';
import type { DragEvent } from 'react';
import type { RowRecord } from 'grist-plugin-api';
import { isSelfOrDescendant, parentIdOf } from './noteTree';
import type { ChildrenMap } from './noteTree';

interface DropActions {
  /** Place a note in `list` before `beforeId`, or last when null. */
  onPlace: (id: number, beforeId: number | null, list: RowRecord[], parentId: number) => void;
  /** Move a note last under a parent, 0 being the root. */
  onMoveUnder: (id: number, parentId: number) => void;
}

export const groupKeyOf = (parentId: number) => (parentId ? `children-${parentId}` : 'root');

const isInTopHalf = (e: DragEvent) => {
  const rect = e.currentTarget.getBoundingClientRect();
  return e.clientY - rect.top < rect.height / 2;
};

/** Drag and drop in the notes tree: top half of a row inserts before it, bottom half nests under it. */
export function useNoteDrag(records: RowRecord[], childrenMap: ChildrenMap, { onPlace, onMoveUnder }: DropActions) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropBeforeId, setDropBeforeId] = useState<number | 'end' | null>(null);
  const [dropGroup, setDropGroup] = useState<string | null>(null);
  const [folderDropTarget, setFolderDropTarget] = useState<number | null>(null);

  const dragged = draggingId === null ? undefined : records.find((r) => r.id === draggingId);

  const clearDrag = () => {
    setDraggingId(null); setDropBeforeId(null); setDropGroup(null); setFolderDropTarget(null);
  };

  const canDropOnItem = (item: RowRecord) =>
    dragged !== undefined && !isSelfOrDescendant(childrenMap, dragged.id, item.id);

  // The end of a list takes its own notes; the root's end also takes any nested note out.
  const canDropAtEnd = (groupKey: string) =>
    dragged !== undefined && (groupKey === 'root' || groupKeyOf(parentIdOf(dragged)) === groupKey);

  return {
    state: { draggingId, dropBeforeId, dropGroup, folderDropTarget },
    handlers: {
      onDragStart: (e: DragEvent, id: number) => {
        e.dataTransfer.effectAllowed = 'move';
        setDraggingId(id);
      },
      onDragEnd: clearDrag,
      onDragOverItem: (e: DragEvent, item: RowRecord, groupKey: string) => {
        if (!canDropOnItem(item)) {
          setDropBeforeId(null); setDropGroup(null); setFolderDropTarget(null);
          return;
        }
        e.preventDefault();
        const before = isInTopHalf(e);
        setDropBeforeId(before ? item.id : null);
        setDropGroup(before ? groupKey : null);
        setFolderDropTarget(before ? null : item.id);
      },
      onDropItem: (e: DragEvent, item: RowRecord, group: RowRecord[]) => {
        e.preventDefault();
        if (dragged && canDropOnItem(item)) {
          if (isInTopHalf(e)) onPlace(dragged.id, item.id, group, parentIdOf(item));
          else onMoveUnder(dragged.id, item.id);
        }
        clearDrag();
      },
      onDragOverEnd: (e: DragEvent, groupKey: string) => {
        if (!canDropAtEnd(groupKey)) return;
        e.preventDefault();
        setDropBeforeId('end'); setDropGroup(groupKey); setFolderDropTarget(null);
      },
      onDropEnd: (e: DragEvent, groupKey: string, list: RowRecord[]) => {
        e.preventDefault();
        if (dragged && canDropAtEnd(groupKey)) {
          if (groupKeyOf(parentIdOf(dragged)) === groupKey) onPlace(dragged.id, null, list, parentIdOf(dragged));
          else onMoveUnder(dragged.id, 0);
        }
        clearDrag();
      },
    },
  };
}
