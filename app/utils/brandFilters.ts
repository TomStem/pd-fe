import { texts, type FilterGroup } from './facetFilters';
import { addedSorts, isAddedSort, sortByAdded } from './sorting';

export const brandSearchText = (b: BrandView) => texts(b.name, b.country?.name, b.company?.name, ...b.distilleries.map(d => d.name));

export const brandFilterGroups: FilterGroup<BrandView>[] = [
  { key: 'country', label: 'Country', values: b => (b.country ? [{ value: b.country.slug, label: b.country.name }] : []) },
  { key: 'company', label: 'Company', values: b => (b.company ? [{ value: b.company.slug, label: b.company.name }] : []) },
];

export const brandSorts = [
  { value: 'name', label: 'Name A–Z' },
  { value: 'whiskies', label: 'Most whiskies' },
  ...addedSorts,
] as const;

export type BrandSort = (typeof brandSorts)[number]['value'];

const collator = new Intl.Collator('en', { sensitivity: 'base' });

/** Alphabetical, or by number of whiskies (most first, ties by name); the input stays as it is. */
export function sortBrands(brands: BrandView[], sort: BrandSort): BrandView[] {
  if (isAddedSort(sort)) return sortByAdded(brands, sort, b => b.name);
  const byName = (a: BrandView, b: BrandView) => collator.compare(a.name, b.name);
  return [...brands].sort(sort === 'whiskies' ? (a, b) => b.whiskyCount - a.whiskyCount || byName(a, b) : byName);
}

/** "3 whiskies" / "1 whisky" */
export const whiskyCountLabel = (count: number) => `${count} ${count === 1 ? 'whisky' : 'whiskies'}`;

/** First letter of a name, for the monogram tile of a brand without a logo. */
export const monogram = (name: string) => [...name.trim()][0]?.toUpperCase() ?? '?';
