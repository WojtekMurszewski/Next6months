export interface Ordered {
  id: string;
  /** Position set by dragging; missing until the first time, then the item goes last. */
  order?: number;
}

/** Items without a position keep their original sequence, after the ones that have it. */
export function sortByOrder<T extends Ordered>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const [x, y] = [a.order ?? Infinity, b.order ?? Infinity];
    return x === y ? 0 : x - y;
  });
}

/**
 * New positions after dragging within a visible part of the list (e.g. today's habits).
 * The visible items swap places among themselves; hidden ones stay where they were.
 * Returns only the positions that changed.
 */
export function reorder(sorted: Ordered[], visibleIds: string[]): Record<string, number> {
  const visible = new Set(visibleIds);
  const queue = [...visibleIds];
  const changed: Record<string, number> = {};
  sorted.forEach((item, position) => {
    const id = visible.has(item.id) ? queue.shift()! : item.id;
    if (sorted.find((i) => i.id === id)?.order !== position) changed[id] = position;
  });
  return changed;
}
