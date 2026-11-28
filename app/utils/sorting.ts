const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export const addedSorts = [
  { value: 'added-desc', label: 'Recently added' },
  { value: 'added-asc', label: 'Oldest added' },
] as const;

export type AddedSort = (typeof addedSorts)[number]['value'];

export const isAddedSort = (sort: string): sort is AddedSort => sort === 'added-desc' || sort === 'added-asc';

/** By `addedAt`, newest or oldest first; entries without a date go last in both directions, ties by name A–Z. */
export function sortByAdded<T extends { addedAt?: string }>(items: T[], direction: AddedSort, nameOf: (item: T) => string): T[] {
  const time = (item: T) => {
    const ms = item.addedAt ? Date.parse(item.addedAt) : Number.NaN;
    return Number.isNaN(ms) ? undefined : ms;
  };
  const sign = direction === 'added-desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const ta = time(a);
    const tb = time(b);
    if (ta === undefined || tb === undefined) {
      if (ta !== tb) return ta === undefined ? 1 : -1;
    }
    else if (ta !== tb) {
      return sign * (ta - tb);
    }
    return collator.compare(nameOf(a), nameOf(b));
  });
}
