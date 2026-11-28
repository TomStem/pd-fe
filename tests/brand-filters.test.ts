import { describe, expect, it } from 'vitest';
import { facetGroups, filterItems, searchItems } from '../app/utils/facetFilters';
import { brandFilterGroups, brandSearchText, monogram, sortBrands, whiskyCountLabel } from '../app/utils/brandFilters';

const japan = { slug: 'japan', name: 'Japan', flag: undefined };
const scotland = { slug: 'scotland', name: 'Scotland', flag: undefined };
const suntory = { slug: 'suntory', name: 'Suntory Global Spirits' } as BrandView['company'];

const brand = (name: string, extra: Partial<BrandView> = {}) =>
  ({ slug: name.toLowerCase(), name, whiskyCount: 1, distilleries: [], ...extra }) as BrandView;

const brands = [
  brand('Yamazaki', { country: japan, company: suntory, whiskyCount: 3, distilleries: [{ slug: 'yamazaki', name: 'Yamazaki' }] }),
  brand('Lagavulin', { country: scotland, whiskyCount: 5 }),
  brand('Ardbeg', { country: scotland, whiskyCount: 5 }),
  brand('Loose'),
];

const options = (items = brands) => Object.fromEntries(facetGroups(items, brandFilterGroups).map(g => [g.key, g.options.map(o => [o.value, o.count])]));
const sorted = (sort: 'name' | 'whiskies') => sortBrands(brands, sort).map(b => b.name);

describe('brand filters', () => {
  it('offers countries, and hides the company group while fewer than two companies exist', () => {
    expect(options()).toEqual({ country: [['japan', 1], ['scotland', 2]] });
    const two = [...brands, brand('Other', { company: { slug: 'diageo', name: 'Diageo' } as BrandView['company'] })];
    expect(options(two).company).toEqual([['diageo', 1], ['suntory', 1]]);
    expect(filterItems(two, brandFilterGroups, { company: ['diageo'] }).map(b => b.name)).toEqual(['Other']);
  });

  it('searches name, country, company and distilleries', () => {
    const found = (query: string) => searchItems(brands, brandSearchText, query).map(b => b.name);
    expect(found('suntory')).toEqual(['Yamazaki']);
    expect(found('scot')).toEqual(['Lagavulin', 'Ardbeg']);
    expect(found('loose')).toEqual(['Loose']);
  });
});

describe('brand sorting', () => {
  it('sorts by name or by most whiskies with ties by name, without touching the input', () => {
    expect(sorted('name')).toEqual(['Ardbeg', 'Lagavulin', 'Loose', 'Yamazaki']);
    expect(sorted('whiskies')).toEqual(['Ardbeg', 'Lagavulin', 'Yamazaki', 'Loose']);
    expect(brands.map(b => b.name)[0]).toBe('Yamazaki');
  });
});

describe('brand helpers', () => {
  it('labels counts and makes monograms', () => {
    expect(whiskyCountLabel(1)).toBe('1 whisky');
    expect(whiskyCountLabel(3)).toBe('3 whiskies');
    expect(monogram(' foggy Quay')).toBe('F');
    expect(monogram('')).toBe('?');
  });
});
