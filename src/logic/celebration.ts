/** A random index other than the last one, so that the same picture never comes twice in a row. */
export function pickOther(count: number, last: number | null, random: () => number = Math.random): number {
  if (last === null || last >= count || count < 2) return Math.floor(random() * count);
  const index = Math.floor(random() * (count - 1));
  return index < last ? index : index + 1;
}
