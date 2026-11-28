import { byFixedOrder, texts, type FilterGroup } from './facetFilters';
import { addedSorts, isAddedSort, sortByAdded } from './sorting';

export const distillerySearchText = (d: DistilleryView) => texts(d.name, d.town, d.region?.name, d.country.name, d.company?.name, ...d.brands.map(b => b.name));

export const distilleryFilterGroups: FilterGroup<DistilleryView>[] = [
  { key: 'country', label: 'Country', values: d => [{ value: d.country.slug, label: d.country.name }] },
  { key: 'region', label: 'Region', values: d => (d.region ? [{ value: d.region.slug, label: d.region.name }] : []) },
  { key: 'company', label: 'Company', values: d => (d.company ? [{ value: d.company.slug, label: d.company.name }] : []) },
  { key: 'brand', label: 'Brand', values: d => d.brands.map(b => ({ value: b.slug, label: b.name })) },
  {
    key: 'visitable',
    label: 'Visiting',
    values: d => (d.visitable === undefined ? [] : [d.visitable ? { value: 'yes', label: 'Open to visitors' } : { value: 'no', label: 'Not open to visitors' }]),
    compare: byFixedOrder(['yes', 'no']),
  },
];

export const distillerySorts = [
  { value: 'name', label: 'Name A–Z' },
  ...addedSorts,
] as const;

export type DistillerySort = (typeof distillerySorts)[number]['value'];

const collator = new Intl.Collator('en', { sensitivity: 'base' });

/** Alphabetical (the default), or by date added; the input stays as it is. */
export function sortDistilleries(distilleries: DistilleryView[], sort: DistillerySort): DistilleryView[] {
  if (isAddedSort(sort)) return sortByAdded(distilleries, sort, d => d.name);
  return [...distilleries].sort((a, b) => collator.compare(a.name, b.name));
}
