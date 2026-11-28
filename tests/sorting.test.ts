import { describe, expect, it } from 'vitest';
import { addedSorts, sortByAdded } from '../app/utils/sorting';
import { brandSorts, sortBrands } from '../app/utils/brandFilters';
import { distillerySorts, sortDistilleries } from '../app/utils/distilleryFilters';
import { sortTastings, tastingSorts } from '../app/utils/tastingFilters';
import { sortWhiskies, whiskySorts } from '../app/utils/whiskyFilters';

const item = (name: string, addedAt?: string) => ({ name, addedAt });
const items = [
  item('Delta', '2026-03-01T00:00:00Z'),
  item('Beta', '2026-05-01T00:00:00Z'),
  item('Zulu'),
  item('Alpha'),
  item('Gamma', '2026-03-01T00:00:00Z'),
  item('Broken', 'nonsense'),
];
const names = (list: { name: string }[]) => list.map(i => i.name);

describe('sortByAdded', () => {
  it('puts the newest first, ties and undated by name, undated last', () => {
    expect(names(sortByAdded(items, 'added-desc', i => i.name))).toEqual(['Beta', 'Delta', 'Gamma', 'Alpha', 'Broken', 'Zulu']);
  });

  it('puts the oldest first and still keeps undated last', () => {
    expect(names(sortByAdded(items, 'added-asc', i => i.name))).toEqual(['Delta', 'Gamma', 'Beta', 'Alpha', 'Broken', 'Zulu']);
  });

  it('does not change the input', () => {
    const before = names(items);
    sortByAdded(items, 'added-desc', i => i.name);
    expect(names(items)).toEqual(before);
  });

  it('offers consistent labels', () => {
    expect(addedSorts.map(s => [s.value, s.label])).toEqual([['added-desc', 'Recently added'], ['added-asc', 'Oldest added']]);
  });
});

describe('added sorts per list', () => {
  const whiskies = items as unknown as WhiskyView[];
  const brands = items.map(i => ({ ...i, whiskyCount: 1 })) as unknown as BrandView[];
  const distilleries = items as unknown as DistilleryView[];
  const tastings = items.map(i => ({ title: i.name, name: i.name, addedAt: i.addedAt, date: '2020-01-01T00:00:00Z' })) as unknown as TastingView[];
  const newest = ['Beta', 'Delta', 'Gamma', 'Alpha', 'Broken', 'Zulu'];

  it('keeps each default and offers the added options last', () => {
    expect(whiskySorts[0].value).toBe('name');
    expect(brandSorts[0].value).toBe('name');
    expect(tastingSorts[0].value).toBe('newest');
    expect(distillerySorts.map(s => s.value)).toEqual(['name', 'added-desc', 'added-asc']);
    for (const sorts of [whiskySorts, brandSorts, tastingSorts]) expect(sorts.slice(-2).map(s => s.value)).toEqual(['added-desc', 'added-asc']);
  });

  it('sorts whiskies, brands, distilleries and tastings', () => {
    expect(names(sortWhiskies(whiskies, 'added-desc'))).toEqual(newest);
    expect(names(sortBrands(brands, 'added-desc'))).toEqual(newest);
    expect(names(sortDistilleries(distilleries, 'added-desc'))).toEqual(newest);
    expect(sortTastings(tastings, 'added-asc').map(t => t.title)).toEqual(['Delta', 'Gamma', 'Beta', 'Alpha', 'Broken', 'Zulu']);
  });

  it('sorts distilleries A–Z by default, ignoring case', () => {
    const mixed = ['zulu', 'Alpha', 'beta'].map(n => item(n)) as unknown as DistilleryView[];
    expect(names(sortDistilleries(mixed, 'name'))).toEqual(['Alpha', 'beta', 'zulu']);
  });
});
