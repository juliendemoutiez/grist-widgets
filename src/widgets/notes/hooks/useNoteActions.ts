import type { RowRecord } from 'grist-plugin-api';
import { useGrist } from '@lib';
import {
  CONTENT_COL, DEFAULT_ICON, ICON_COL, ORDER_COL, PARENT_COL, S_ACTIVE, S_DELETED, STATUS_COL,
  T_DAILY, T_NOTE, TITLE_COL, TYPE_COL,
} from '../constants';
import { collectSubtree, nextOrder, placeBefore } from '../nav/noteTree';
import type { ChildrenMap } from '../nav/noteTree';

function todayTitle(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`;
}

/** Writes on the notes table. They all reject on failure, once GristProvider has reported it. */
export function useNoteActions(allRecords: RowRecord[], roots: RowRecord[], childrenMap: ChildrenMap) {
  const { createLinkedRecord, updateLinkedRecord, updateLinkedRecords } = useGrist();

  const siblingsUnder = (parentId: number) => (parentId ? childrenMap.get(parentId) ?? [] : roots);

  return {
    createNote: (parentId = 0) =>
      createLinkedRecord({
        [TITLE_COL]:   '',
        [CONTENT_COL]: '',
        [TYPE_COL]:    T_NOTE,
        [ICON_COL]:    DEFAULT_ICON,
        [STATUS_COL]:  S_ACTIVE,
        [PARENT_COL]:  parentId,
        [ORDER_COL]:   nextOrder(siblingsUnder(parentId)),
      }),

    /** Today's daily note, created when there is none yet. */
    openDaily: async (): Promise<{ id: number; existed: boolean }> => {
      const title = todayTitle();
      const existing = allRecords.find(
        (r) => r[TYPE_COL] === T_DAILY && r[TITLE_COL] === title && r[STATUS_COL] !== S_DELETED,
      );
      if (existing) return { id: existing.id, existed: true };
      const id = await createLinkedRecord({ [TITLE_COL]: title, [CONTENT_COL]: '', [TYPE_COL]: T_DAILY });
      return { id, existed: false };
    },

    /** Archive or delete a note along with everything below it. */
    setStatus: (id: number, status: string) =>
      updateLinkedRecords(collectSubtree(childrenMap, id).map((noteId) => ({ id: noteId, fields: { [STATUS_COL]: status } }))),

    /** Place a note in `list` before `beforeId` (last when null), all of the list being under `parentId`. */
    placeInList: (id: number, beforeId: number | null, list: RowRecord[], parentId: number) =>
      updateLinkedRecords(placeBefore(list, id, beforeId).map((noteId, i) => ({
        id: noteId,
        fields: { [PARENT_COL]: parentId, [ORDER_COL]: (i + 1) * 10 },
      }))),

    /** Move a note last under a parent, 0 being the root. */
    moveUnder: (id: number, parentId: number) =>
      updateLinkedRecord(id, { [PARENT_COL]: parentId, [ORDER_COL]: nextOrder(siblingsUnder(parentId)) }),
  };
}
