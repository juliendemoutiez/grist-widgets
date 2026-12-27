import type { RowRecord } from 'grist-plugin-api';
import { useGrist } from '@lib';
import { COMPLETION_COL, DEFAULT_NAME, DONE_COL, LISTE_COL, NAME_COL, ORDRE_COL, SUPPRIME_COL } from '../constants';
import { fieldsForMove, fieldsForNewTask, nextOrder, reorderUpdates } from '../tasks/taskList';
import type { TaskFilter } from '../tasks/taskList';

/** Writes on the tasks table. They all reject on failure, once GristProvider has reported it. */
export function useTaskActions() {
  const { createLinkedRecord, updateLinkedRecord, updateLinkedRecords } = useGrist();

  return {
    /** Create a task last in the list of a view, returns its id. */
    createTask: (name: string, filter: TaskFilter, list: RowRecord[]) =>
      createLinkedRecord({
        ...fieldsForNewTask(filter),
        [NAME_COL]: name || DEFAULT_NAME,
        [ORDRE_COL]: nextOrder(list),
      }),

    renameTask: (id: number, name: string) => updateLinkedRecord(id, { [NAME_COL]: name || DEFAULT_NAME }),

    /** A completed task leaves its section. */
    setDone: (id: number, done: boolean) =>
      updateLinkedRecord(id, done
        ? { [DONE_COL]: true, [COMPLETION_COL]: Math.floor(Date.now() / 1000), [LISTE_COL]: '' }
        : { [DONE_COL]: false, [COMPLETION_COL]: null }),

    deleteTask: (id: number) => updateLinkedRecord(id, { [SUPPRIME_COL]: true }),

    moveTo: (id: number, target: TaskFilter) => updateLinkedRecord(id, fieldsForMove(target)),

    /** Place a task in its list before `beforeId`, or last when null. */
    placeInList: (id: number, beforeId: number | null, list: RowRecord[]) =>
      updateLinkedRecords(reorderUpdates(list, id, beforeId)),
  };
}
