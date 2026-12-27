/** Ids of a list once `id` is placed before `beforeId`, or last when null. `id` may come from another list. */
export function placeBefore(list: { id: number }[], id: number, beforeId: number | null): number[] {
  const all = list.map((item) => item.id);
  if (beforeId === id) return all; // dropped right where it was
  const ids = all.filter((i) => i !== id);
  const at = beforeId === null ? -1 : ids.indexOf(beforeId);
  ids.splice(at === -1 ? ids.length : at, 0, id);
  return ids;
}
