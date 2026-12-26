import type { RowRecord } from 'grist-plugin-api';
import { CREATED_COL, ORDER_COL, PARENT_COL, S_ARCHIVED, S_DELETED, STATUS_COL, T_DAILY, TYPE_COL } from '../constants';

/** Children of each note, whatever their status, sorted by order. */
export type ChildrenMap = Map<number, RowRecord[]>;

const orderOf = (r: RowRecord) => Number(r[ORDER_COL]) || 0;
const byOrder = (a: RowRecord, b: RowRecord) => orderOf(a) - orderOf(b);

export const parentIdOf = (r: RowRecord) => Number(r[PARENT_COL]) || 0;

/** Shown in the main tree: neither archived, deleted nor a daily note. */
const isInTree = (r: RowRecord) =>
  r[STATUS_COL] !== S_ARCHIVED && r[STATUS_COL] !== S_DELETED && r[TYPE_COL] !== T_DAILY;

export function buildChildrenMap(records: RowRecord[]): ChildrenMap {
  const map: ChildrenMap = new Map();
  for (const r of records) {
    const parentId = parentIdOf(r);
    if (!parentId) continue;
    const siblings = map.get(parentId);
    if (siblings) siblings.push(r); else map.set(parentId, [r]);
  }
  for (const siblings of map.values()) siblings.sort(byOrder);
  return map;
}

export function getRoots(records: RowRecord[]): RowRecord[] {
  return records.filter((r) => !parentIdOf(r) && isInTree(r)).sort(byOrder);
}

export function getTreeChildren(map: ChildrenMap, id: number): RowRecord[] {
  return (map.get(id) ?? []).filter(isInTree);
}

/** Archived notes whose parent is not archived itself. */
export function getArchivedRoots(records: RowRecord[]): RowRecord[] {
  const archived = records.filter((r) => r[STATUS_COL] === S_ARCHIVED);
  const ids = new Set(archived.map((r) => r.id));
  return archived.filter((r) => !ids.has(parentIdOf(r))).sort(byOrder);
}

export function getArchivedChildren(map: ChildrenMap, id: number): RowRecord[] {
  return (map.get(id) ?? []).filter((r) => r[STATUS_COL] === S_ARCHIVED);
}

/** Daily notes, latest first. */
export function getDailyNotes(records: RowRecord[]): RowRecord[] {
  const createdAt = (r: RowRecord) => Number(r[CREATED_COL]) || 0;
  return records
    .filter((r) => r[TYPE_COL] === T_DAILY && r[STATUS_COL] !== S_DELETED)
    .sort((a, b) => createdAt(b) - createdAt(a));
}

/**
 * Ids of a note and its descendants, to change their status together so that children never
 * outlive their parent. Deleted descendants are left out: archiving must not bring them back.
 */
export function collectSubtree(map: ChildrenMap, id: number): number[] {
  const ids = new Set<number>();
  const visit = (nodeId: number) => {
    if (ids.has(nodeId)) return; // corrupted data may hold a loop
    ids.add(nodeId);
    for (const child of map.get(nodeId) ?? []) {
      if (child[STATUS_COL] !== S_DELETED) visit(child.id);
    }
  };
  visit(id);
  return [...ids];
}

/** Whether `id` is `ancestorId` or sits below it. Moving a note there would detach the branch from the tree. */
export function isSelfOrDescendant(map: ChildrenMap, ancestorId: number, id: number): boolean {
  const seen = new Set<number>();
  const visit = (nodeId: number): boolean => {
    if (nodeId === id) return true;
    if (seen.has(nodeId)) return false;
    seen.add(nodeId);
    return (map.get(nodeId) ?? []).some((child) => visit(child.id));
  };
  return visit(ancestorId);
}

/** Order value placing a note after all its siblings. */
export function nextOrder(siblings: RowRecord[]): number {
  return Math.max(0, ...siblings.map(orderOf)) + 10;
}

/** Ids of a list once `id` is placed before `beforeId`, or last when null. `id` may come from another list. */
export function placeBefore(list: RowRecord[], id: number, beforeId: number | null): number[] {
  const ids = list.map((r) => r.id).filter((i) => i !== id);
  const at = beforeId === null ? -1 : ids.indexOf(beforeId);
  ids.splice(at === -1 ? ids.length : at, 0, id);
  return ids;
}
