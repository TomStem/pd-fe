import { describe, expect, it } from 'vitest';
import { collapseTrail, createTrailStore, extendTrail, MAX_TRAIL, pathnameOf, resolveTrail, sectionTrail } from '../app/utils/breadcrumbTrail';
import type { Crumb } from '../app/utils/breadcrumbTrail';

const c = (label: string, path = `/x/${label.toLowerCase()}`): Crumb => ({ label, path });
const labels = (trail: Crumb[]) => trail.map(t => t.label);
const memory = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('sectionTrail', () => {
  it('is the list itself, keeping the query', () => {
    expect(sectionTrail('/distilleries?country=scotland')).toEqual([{ label: 'Distilleries', path: '/distilleries?country=scotland' }]);
    expect(sectionTrail('/countries/')).toEqual([{ label: 'Countries', path: '/countries/' }]);
  });

  it('is undefined for anything else', () => {
    expect(sectionTrail('/')).toBeUndefined();
    expect(sectionTrail('/distilleries/tobermory')).toBeUndefined();
    expect(pathnameOf('/a/b?x=1#h')).toBe('/a/b');
  });
});

describe('extendTrail', () => {
  const defaults = [c('Distilleries', '/distilleries'), c('Tobermory', '/distilleries/tobermory')];

  it('falls back to the default without a previous trail', () => {
    expect(extendTrail(undefined, defaults)).toEqual(defaults);
    expect(extendTrail([], defaults)).toEqual(defaults);
  });

  it('appends to the trail of the previous page', () => {
    const prev = [{ label: 'Countries', path: '/countries' }, c('Scotland', '/countries/scotland')];
    expect(labels(extendTrail(prev, defaults))).toEqual(['Countries', 'Scotland', 'Tobermory']);
  });

  it('keeps the query of a list crumb', () => {
    const prev = [{ label: 'Distilleries', path: '/distilleries?country=scotland' }];
    expect(extendTrail(prev, defaults)[0]!.path).toBe('/distilleries?country=scotland');
  });

  it('cuts back when the page is already in the trail (loop)', () => {
    const prev = [c('Whiskies', '/whiskies'), c('Oban 14', '/whiskies/oban-14'), c('Oban', '/distilleries/oban')];
    const back = extendTrail(prev, [c('Whiskies', '/whiskies'), c('Oban 14 (renamed)', '/whiskies/oban-14')]);
    expect(labels(back)).toEqual(['Whiskies', 'Oban 14 (renamed)']);
  });

  it('ignores the query when looking for a loop', () => {
    const prev = [c('Distilleries', '/distilleries?country=scotland'), c('A', '/a')];
    expect(extendTrail(prev, [c('Distilleries', '/distilleries')])).toEqual([c('Distilleries', '/distilleries')]);
  });

  it('drops a lone Home crumb when appending', () => {
    const company = [c('Home', '/'), c('CVH Spirits', '/companies/cvh')];
    expect(labels(extendTrail(company, [c('Distilleries', '/distilleries'), c('Tobermory', '/distilleries/tobermory')]))).toEqual(['CVH Spirits', 'Tobermory']);
  });

  it('keeps the first and the newest crumbs when the trail grows beyond the maximum', () => {
    let trail = [c('Start', '/start')];
    for (let i = 0; i < MAX_TRAIL + 5; i++) trail = extendTrail(trail, [c('d', '/d'), c(`P${i}`, `/p/${i}`)]);
    expect(trail).toHaveLength(MAX_TRAIL);
    expect(trail[0]!.label).toBe('Start');
    expect(trail.at(-1)!.label).toBe(`P${MAX_TRAIL + 4}`);
  });
});

describe('collapseTrail', () => {
  const trail = (n: number) => Array.from({ length: n }, (_, i) => c(`C${i}`));
  const shape = (n: number) => collapseTrail(trail(n)).map(s => `${s.crumb?.label ?? '…'}${s.only ? `:${s.only}` : ''}`);

  it('shows up to three crumbs as they are', () => {
    expect(shape(2)).toEqual(['C0', 'C1']);
    expect(shape(3)).toEqual(['C0', 'C1', 'C2']);
  });

  it('collapses four crumbs on mobile only', () => {
    expect(shape(4)).toEqual(['C0', 'C1:desktop', '…:mobile', 'C2', 'C3']);
  });

  it('collapses five or more into first … last two', () => {
    expect(shape(5)).toEqual(['C0', '…', 'C3', 'C4']);
    expect(shape(9)).toEqual(['C0', '…', 'C7', 'C8']);
  });
});

describe('trail store and resolveTrail with a fake history', () => {
  const dists = c('Distilleries', '/distilleries');
  const page = (label: string, path: string) => [c(label === 'Distilleries' ? 'Distilleries' : 'Distilleries', '/distilleries'), c(label, path)];

  it('restores the trail of a history entry on Back/Forward and refresh', () => {
    const store = createTrailStore(memory());
    store.set('1|/distilleries', [dists]);
    // 2: list → Tobermory (link click)
    const t2 = resolveTrail(store, { kind: 'push', key: '2|/distilleries/tobermory', prevKey: '1|/distilleries' }, page('Tobermory', '/distilleries/tobermory'));
    expect(labels(t2)).toEqual(['Distilleries', 'Tobermory']);
    // 3: Tobermory → Scotland → Islay
    store.set('3|/countries/scotland', [c('Distilleries', '/distilleries'), c('Tobermory', '/distilleries/tobermory'), c('Scotland', '/countries/scotland')]);
    // Back to 2 restores its own trail, not the default
    const back = resolveTrail(store, { kind: 'pop', key: '2|/distilleries/tobermory' }, [c('Distilleries', '/distilleries'), c('Tobermory', '/distilleries/tobermory')]);
    expect(labels(back)).toEqual(['Distilleries', 'Tobermory']);
    // Forward to 3 restores the longer trail
    const fwd = resolveTrail(store, { kind: 'pop', key: '3|/countries/scotland' }, [c('Countries', '/countries'), c('Scotland', '/countries/scotland')]);
    expect(labels(fwd)).toEqual(['Distilleries', 'Tobermory', 'Scotland']);
    // A refresh (hydrate) of entry 3 does the same
    expect(labels(resolveTrail(store, { kind: 'hydrate', key: '3|/countries/scotland' }, [c('Countries', '/countries'), c('Scotland', '/countries/scotland')]))).toEqual(['Distilleries', 'Tobermory', 'Scotland']);
  });

  it('falls back to the default for an unknown entry (shared link, new tab)', () => {
    const store = createTrailStore(memory());
    const defaults = [dists, c('Tobermory', '/distilleries/tobermory')];
    expect(resolveTrail(store, { kind: 'hydrate', key: '0|/distilleries/tobermory' }, defaults)).toEqual(defaults);
    expect(resolveTrail(store, { kind: 'pop', key: '5|/x' }, defaults)).toEqual(defaults);
    expect(resolveTrail(store, { kind: 'push', key: '6|/x', prevKey: 'nope' }, defaults)).toEqual(defaults);
  });

  it('puts the current label and path on the last crumb', () => {
    const store = createTrailStore(memory());
    store.set('1|/a', [c('A', '/a'), c('Old name', '/b')]);
    expect(resolveTrail(store, { kind: 'pop', key: '1|/a' }, [c('A', '/a'), c('New name', '/b?x=1')])[1]).toEqual({ label: 'New name', path: '/b?x=1' });
  });

  it('stores at most `cap` entries and survives broken storage', () => {
    const storage = memory();
    const store = createTrailStore(storage, 2);
    store.set('a', [c('A')]);
    store.set('b', [c('B')]);
    store.set('c', [c('C')]);
    expect(store.get('a')).toBeUndefined();
    expect(store.get('c')).toBeDefined();
    storage.setItem('pd-trails', '{not json');
    expect(store.get('c')).toBeUndefined();
    const blocked = () => {
      throw new Error('blocked');
    };
    expect(() => createTrailStore({ getItem: blocked, setItem: blocked }).set('a', [])).not.toThrow();
  });
});
