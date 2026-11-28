import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchContentfulStore, mapStore, type RawContent } from '../server/utils/content/contentful';
import { flagForCountry } from '../server/utils/content/flags';
import { getCountryDetail, getHome, getRegionDetail, getSitemapPaths, getTastings, getWhiskyDetail } from '../server/utils/content/queries';
import { slugify, teaser } from '../server/utils/content/text';

const client = vi.hoisted(() => ({ getContentTypes: vi.fn(), getEntries: vi.fn() }));
vi.mock('contentful', () => ({ createClient: () => ({ withoutUnresolvableLinks: client }) }));

const entry = (id: string, fields: Record<string, unknown>, createdAt = '2024-01-01T00:00:00Z') => ({ sys: { id, createdAt }, fields });
const link = (id: string) => entry(id, {});
const asset = (url: string) => ({ sys: { id: `asset-${url}` }, fields: { file: { url } } });
const doc = (...paragraphs: string[]) => ({
  nodeType: 'document',
  data: {},
  content: paragraphs.map(value => ({
    nodeType: 'paragraph',
    data: {},
    content: [{ nodeType: 'text', value, marks: [{ type: 'bold' }], data: {} }],
  })),
});

const empty: RawContent = { company: [], brands: [], bottlers: [], countries: [], regions: [], distilleries: [], whiskies: [], reviews: [], tastings: [], trips: [] };

const raw: RawContent = {
  ...empty,
  countries: [
    entry('c1', { name: 'Scotland', description: doc('Land of single malt.') }),
    entry('c2', { name: 'United States' }),
    entry('c3', { name: 'Atlantis' }),
  ],
  regions: [entry('r1', { regionName: 'Islay', country: link('c1') }), entry('r2', { regionName: 'Kentucky', country: link('c2') })],
  distilleries: [
    entry('d1', {
      name: 'Fake distillery',
      slug: 'fake-distillery',
      image: asset('//images.example.test/d1.jpg'),
      location: { lat: 55.6, lon: -6.1 },
      country: link('c1'),
      region: link('r1'),
    }),
    entry('d2', { name: 'Regionless distillery', slug: 'regionless', image: asset('//images.example.test/d2.jpg'), country: link('c2') }),
  ],
  whiskies: [
    entry('w1', {
      name: 'Fake 10 Years',
      slug: 'fake-10-years',
      age: 10,
      isNas: false,
      alcoholPercentage: 40.5,
      cask: ['Bourbon', 'Sherry'],
      description: doc('Een <rokerige> klassieker.'),
      notes: doc('Rook'),
      country: link('c1'),
      distilleries: [link('d1')],
    }),
    entry('w2', { name: 'Fake NAS', slug: 'fake-nas', isNas: true, alcoholPercentage: 46, cask: [], distilleries: [link('d1')], country: link('c1') }),
  ],
  reviews: [
    entry('v1', { title: 'Mooi', rating: 5, whisky: link('w1'), description: doc('Lekker') }),
    entry('v2', { title: 'Goed', rating: 4, whisky: link('w1') }),
    entry('v3', { title: 'Verweesd', rating: 3, whisky: link('missing') }),
  ],
  tastings: [
    entry('t1', { name: '#11 Cask finishes', date: '2024-09-28T17:00+02:00', location: 'Ergens', images: [asset('//images.example.test/t1a.jpg'), asset('//images.example.test/t1b.jpg')], whiskies: [link('w1'), link('missing')], description: doc('Een avond over vaten.') }),
    entry('t2', { name: 'Zonder datum' }),
    entry('t3', { name: 'Met regio', date: '2030-01-01T17:00+01:00', regions: [link('r1'), link('r2'), link('r1')], countries: [link('c1'), link('c1')], whiskies: [link('w1')] }),
  ],
};

describe('slugs', () => {
  it('derives readable slugs', () => {
    expect(slugify('United States')).toBe('united-states');
    expect(slugify('#11 Cask finishes')).toBe('11-cask-finishes');
    expect(slugify('Café Ünïcode (2nd)')).toBe('cafe-unicode-2nd');
  });

  it('uses the slug field when present and derives it otherwise', () => {
    const store = mapStore(raw);
    expect(store.countries.map(c => c.slug)).toEqual(['scotland', 'united-states', 'atlantis']);
    expect(store.regions[0]!.slug).toBe('islay');
    expect(store.distilleries[0]!.slug).toBe('fake-distillery');
    expect(store.tastings[0]!.slug).toBe('11-cask-finishes');
  });

  it('keeps the oldest duplicate plain and suffixes the others, independent of order', () => {
    const duplicates = [
      entry('Abc123xyz', { name: 'Peaty Party' }, '2024-01-01T00:00:00Z'),
      entry('Def456uvw', { name: 'Peaty Party' }, '2025-01-01T00:00:00Z'),
      entry('Ghi789rst', { name: 'peaty party!', slug: 'peaty-party' }, '2026-01-01T00:00:00Z'),
    ];
    const expected = { Ghi789rst: 'peaty-party', Abc123xyz: 'peaty-party-abc123', Def456uvw: 'peaty-party-def456' };
    for (const order of [duplicates, [...duplicates].reverse()]) {
      const { countries } = mapStore({ ...empty, countries: order });
      const bySlug = Object.fromEntries(order.map((e, i) => [e.sys.id, countries[i]!.slug]));
      expect(bySlug).toEqual(expected);
    }
  });

  it('skips entries without a name or slug', () => {
    expect(mapStore({ ...empty, countries: [entry('x', {})] }).countries).toEqual([]);
  });
});

describe('mapStore', () => {
  const store = mapStore(raw);

  it('degrades gracefully for missing optional fields', () => {
    const atlantis = store.countries[2]!;
    expect(atlantis).toMatchObject({ intro: '', summary: undefined, flag: undefined, image: undefined });
    expect(store.distilleries[1]).toMatchObject({ regionSlug: undefined, town: undefined, founded: undefined, website: undefined, story: '', location: undefined });
    expect(store.tastings.find(t => t.slug === 'met-regio')).toMatchObject({ location: undefined, summary: undefined, photos: [], image: undefined });
  });

  it('renders rich text and derives teasers', () => {
    expect(store.countries[0]).toMatchObject({ intro: '<p><b>Land of single malt.</b></p>', summary: 'Land of single malt.' });
    expect(store.whiskies[0]!.notes).toBe('<p><b>Rook</b></p>');
    expect(store.whiskies[0]).toMatchObject({ description: '<p><b>Een &lt;rokerige&gt; klassieker.</b></p>', summary: 'Een <rokerige> klassieker.' });
    expect(store.whiskies[1]).toMatchObject({ description: '', summary: undefined });
    expect(store.tastings[0]!.summary).toBe('Een avond over vaten.');
  });

  it('truncates long teasers at a word boundary', () => {
    const long = Array.from({ length: 60 }, () => 'woord').join(' ');
    const result = teaser(long)!;
    expect(result.length).toBeLessThanOrEqual(141);
    expect(result.endsWith('woord…')).toBe(true);
    expect(teaser('  ')).toBeUndefined();
  });

  it('prefers an explicit summary over the derived one', () => {
    const [country] = mapStore({ ...empty, countries: [entry('c', { name: 'Japan', summary: 'Eigen tekst', description: doc('Andere tekst') })] }).countries;
    expect(country!.summary).toBe('Eigen tekst');
  });

  it('normalises asset urls and takes the first tasting image as cover', () => {
    expect(store.distilleries[0]!.image).toBe('https://images.example.test/d1.jpg');
    expect(store.tastings[0]!.photos).toEqual(['https://images.example.test/t1a.jpg', 'https://images.example.test/t1b.jpg']);
    expect(store.tastings[0]!.image).toBe('https://images.example.test/t1a.jpg');
  });

  it('prefers the featured image, then the first gallery image, otherwise none', () => {
    const cover = (fields: Record<string, unknown>) =>
      mapStore({ ...empty, tastings: [entry('t', { name: 'T', date: '2024-01-01T17:00+01:00', ...fields })] }).tastings[0]!;
    const images = [asset('//images.example.test/g1.jpg'), asset('//images.example.test/g2.jpg')];
    const featured = cover({ featuredImage: asset('//images.example.test/f.jpg'), images });
    expect(featured.image).toBe('https://images.example.test/f.jpg');
    expect(featured.photos).toHaveLength(2);
    expect(cover({ images }).image).toBe('https://images.example.test/g1.jpg');
    expect(cover({}).image).toBeUndefined();
  });

  it('resolves links by entry id and ignores unresolvable ones', () => {
    expect(store.regions[0]!.countrySlug).toBe('scotland');
    expect(store.whiskies[0]).toMatchObject({ distillerySlugs: ['fake-distillery'], countrySlug: 'scotland', regionSlug: undefined });
    expect(store.tastings[0]!.whiskySlugs).toEqual(['fake-10-years']);
    expect(store.reviews.map(r => [r.title, r.whiskySlug])).toEqual([['Mooi', 'fake-10-years'], ['Goed', 'fake-10-years']]);
  });

  it('reads the distilleries of a whisky, deduplicated, and ignores the legacy single distillery', () => {
    const whiskies = (fields: Record<string, unknown>) => mapStore({ ...raw, whiskies: [entry('w9', { name: 'W', ...fields })] }).whiskies[0]!;
    expect(whiskies({ distilleries: [link('d1'), link('d2'), link('d1')], distillery: link('d1') }).distillerySlugs).toEqual(['fake-distillery', 'regionless']);
    expect(whiskies({ distilleries: [link('d2')], distillery: link('d1') }).distillerySlugs).toEqual(['regionless']);
    expect(whiskies({ distilleries: [], distillery: link('d1') }).distillerySlugs).toEqual([]);
    expect(whiskies({ distilleries: [link('gone'), link('d2')] }).distillerySlugs).toEqual(['regionless']);
    expect(whiskies({ distilleries: [link('gone')], distillery: link('d1') }).distillerySlugs).toEqual([]);
    expect(whiskies({ distillery: link('d1') }).distillerySlugs).toEqual([]);
  });

  it('ignores the unused `sl` field', () => {
    expect(mapStore({ ...raw, whiskies: [entry('w9', { name: 'Mix', sl: 'x', distilleries: [link('d1')] })] }).whiskies[0]).not.toHaveProperty('sl');
  });

  describe('companies, brands and bottlers', () => {
    const makers = {
      ...raw,
      company: [entry('co1', { name: 'Suntory', slug: 'suntory', founded: 1899, website: 'https://suntory.test', logo: asset('//images.example.test/s.png'), description: doc('Groep') })],
      brands: [
        entry('b1', { name: 'Yamazaki', country: link('c1'), company: link('co1'), founded: 1923 }),
        entry('b2', { name: 'Loose', company: link('gone') }),
      ],
      bottlers: [entry('bo1', { name: 'Indie Bottling', company: link('co1') })],
      distilleries: [...raw.distilleries, entry('d3', { name: 'With group', country: link('c1'), company: link('co1') })],
    };
    const mapped = mapStore(makers);

    it('maps companies, brands and bottlers with their links', () => {
      expect(mapped.companies[0]).toEqual({
        slug: 'suntory', name: 'Suntory', logo: 'https://images.example.test/s.png', website: 'https://suntory.test', founded: 1899, description: '<p><b>Groep</b></p>',
      });
      expect(mapped.brands[0]).toMatchObject({ slug: 'yamazaki', countrySlug: 'scotland', companySlug: 'suntory', founded: 1923, description: '' });
      expect(mapped.brands[1]).toMatchObject({ slug: 'loose', countrySlug: undefined, companySlug: undefined });
      expect(mapped.bottlers[0]).toMatchObject({ slug: 'indie-bottling', companySlug: 'suntory' });
      expect(mapped.distilleries.find(d => d.slug === 'with-group')!.companySlug).toBe('suntory');
    });

    it('resolves the brand and bottler of a whisky by id and ignores links to other entry types or missing entries', () => {
      const whisky = (fields: Record<string, unknown>) => mapStore({ ...makers, whiskies: [entry('w9', { name: 'W', distilleries: [link('d1')], ...fields })] }).whiskies[0]!;
      expect(whisky({ brand: link('b1'), bottler: link('bo1') })).toMatchObject({ brandSlug: 'yamazaki', bottlerSlug: 'indie-bottling' });
      expect(whisky({ brand: link('d1'), bottler: link('b1') })).toMatchObject({ brandSlug: undefined, bottlerSlug: undefined });
      expect(whisky({ brand: link('gone') }).brandSlug).toBeUndefined();
      expect(whisky({}).brandSlug).toBeUndefined();
    });
  });

  it('maps the cask finish like the casks', () => {
    const w = mapStore({ ...raw, whiskies: [entry('w9', { name: 'F', distilleries: [link('d1')], cask: ['Bourbon'], caskFinish: ['PX', 7, 'Port'] }), entry('w8', { name: 'G', distilleries: [link('d1')] })] }).whiskies;
    expect(w[0]).toMatchObject({ casks: ['Bourbon'], caskFinish: ['PX', 'Port'] });
    expect(w[1]!.caskFinish).toEqual([]);
  });

  it('takes the distillery gallery and the featured image with the legacy image field as fallback', () => {
    const distillery = (fields: Record<string, unknown>) => mapStore({ ...empty, distilleries: [entry('d', { name: 'D', country: link('c1'), ...fields })] }).distilleries[0]!;
    const a = asset('//images.example.test/a.jpg');
    const b = asset('//images.example.test/b.jpg');
    const g = asset('//images.example.test/g.jpg');
    expect(distillery({ featuredImage: a, image: b, images: [g] })).toMatchObject({ image: 'https://images.example.test/a.jpg', photos: ['https://images.example.test/g.jpg'] });
    expect(distillery({ image: b }).image).toBe('https://images.example.test/b.jpg');
    expect(distillery({ images: [g, a] }).image).toBe('https://images.example.test/g.jpg');
    expect(distillery({})).toMatchObject({ image: undefined, photos: [] });
  });

  it('maps the tasting number from tastingId and keeps the title clean', () => {
    const t = mapStore({ ...empty, tastings: [entry('t', { name: 'Spice It Up', tastingId: 19, date: '2026-11-14T17:00' }), entry('u', { name: 'No id', date: '2026-11-15' })] }).tastings;
    expect(t.map(x => [x.title, x.number])).toEqual([['Spice It Up', 19], ['No id', undefined]]);
  });

  it('normalises dates to instants in Amsterdam time', () => {
    const t = mapStore({ ...empty, tastings: [
      entry('a', { name: 'Naive winter', date: '2026-11-14T17:00' }),
      entry('b', { name: 'Naive summer', date: '2026-09-12T20:00' }),
      entry('c', { name: 'Offset', date: '2026-11-14T17:00+01:00' }),
      entry('d', { name: 'Bad', date: 'soon' }),
    ] }).tastings;
    expect(t.map(x => x.date)).toEqual(['2026-11-14T16:00:00.000Z', '2026-09-12T18:00:00.000Z', '2026-11-14T16:00:00.000Z']);
  });

  it('maps whisky facts', () => {
    expect(store.whiskies[0]).toMatchObject({ age: 10, isNas: false, abv: 40.5, casks: ['Bourbon', 'Sherry'], caskFinish: [] });
    expect(store.whiskies[1]).toMatchObject({ age: undefined, isNas: true, casks: [] });
  });

  it('skips tastings without a date', () => {
    expect(store.tastings.map(t => t.title)).toEqual(['#11 Cask finishes', 'Met regio']);
  });

  it('maps the optional trips model', () => {
    const { trips } = mapStore({
      ...raw,
      trips: [entry('p1', {
        name: 'Islay 2027',
        startDate: '2027-06-12T00:00+02:00',
        endDate: '2027-06-15',
        country: link('c1'),
        summary: 'Kort',
        report: doc('Verslag'),
        photos: [asset('//images.example.test/p1.jpg')],
        regions: [link('r1')],
        distilleries: [link('d1')],
        seoDescription: 'Seo',
      })],
    });
    expect(trips[0]).toMatchObject({
      slug: 'islay-2027',
      title: 'Islay 2027',
      startDate: '2027-06-11T22:00:00.000Z',
      endDate: '2027-06-14T22:00:00.000Z',
      countrySlug: 'scotland',
      summary: 'Kort',
      report: '<p><b>Verslag</b></p>',
      image: 'https://images.example.test/p1.jpg',
      regionSlugs: ['islay'],
      distillerySlugs: ['fake-distillery'],
      seoDescription: 'Seo',
    });
  });

  it('reads trip images from `images` before the legacy `photos`', () => {
    const trip = (fields: Record<string, unknown>) => mapStore({ ...empty, trips: [entry('p', { name: 'T', startDate: '2027-06-12', ...fields })] }).trips[0]!;
    const a = asset('//images.example.test/a.jpg');
    const b = asset('//images.example.test/b.jpg');
    expect(trip({ images: [a], photos: [b] }).photos).toEqual(['https://images.example.test/a.jpg']);
    expect(trip({ photos: [b] }).photos).toEqual(['https://images.example.test/b.jpg']);
    expect(trip({ featuredImage: asset('//images.example.test/f.jpg'), images: [a] }).image).toBe('https://images.example.test/f.jpg');
    expect(trip({ images: [a] }).image).toBe('https://images.example.test/a.jpg');
    expect(trip({}).endDate).toBe('2027-06-11T22:00:00.000Z');
  });

  it('reads the region name from `name` before the legacy `regionName`', () => {
    const region = (fields: Record<string, unknown>) => mapStore({ ...empty, regions: [entry('r', { country: link('c1'), ...fields })] }).regions[0]!;
    expect(region({ name: 'Islay', regionName: 'Old' }).name).toBe('Islay');
    expect(region({ regionName: 'Old' }).name).toBe('Old');
  });

  it('looks up flags by English country name', () => {
    expect(store.countries.map(c => c.flag)).toEqual([flagForCountry('Scotland'), flagForCountry('United States'), undefined]);
    expect(flagForCountry('Japan')).toBe('🇯🇵');
    expect(flagForCountry('Scotland')).toBe('🏴󠁧󠁢󠁳󠁣󠁴󠁿');
  });
});

describe('queries on mapped content', () => {
  const store = mapStore(raw);
  const now = new Date('2026-11-23T12:00:00+01:00');

  it('averages reviews and lists them on the whisky', () => {
    const detail = getWhiskyDetail(store, 'fake-10-years', now)!;
    expect(detail.whisky).toMatchObject({ reviewCount: 2, averageRating: 4.5 });
    expect(detail.reviews).toHaveLength(2);
    const unrated = getWhiskyDetail(store, 'fake-nas', now)!;
    expect(unrated.whisky).toMatchObject({ reviewCount: 0, averageRating: undefined });
    expect(unrated.reviews).toEqual([]);
  });

  it('adds the region and country of the distillery to those of the whisky', () => {
    const whisky = getWhiskyDetail(store, 'fake-nas', now)!.whisky;
    expect(whisky.regions.map(r => r.slug)).toEqual(['islay']);
    expect(whisky.countries.map(c => c.slug)).toEqual(['scotland']);
  });

  it('shows a whisky of distilleries from several countries in each of them', () => {
    const blend = {
      ...mapStore({ ...raw, whiskies: [entry('w9', { name: 'Mix', distilleries: [link('d1')] })] }),
    };
    blend.whiskies = blend.whiskies.map(w => ({ ...w, distillerySlugs: ['fake-distillery', 'regionless'] }));
    expect(getWhiskyDetail(blend, 'mix', now)!.whisky.countries.map(c => c.slug)).toEqual(['scotland', 'united-states']);
    expect(getHome(blend, now).stats.countries).toBe(2);
  });

  it('maps the entry creation date to addedAt', () => {
    const mapped = mapStore({ ...raw, whiskies: [{ ...entry('w9', { name: 'Dated', distilleries: [link('d1')] }, '2025-05-05T10:00:00Z') }] });
    expect(mapped.whiskies[0]!.addedAt).toBe('2025-05-05T10:00:00Z');
  });

  it('maps the entry creation date of distilleries, brands and tastings too', () => {
    const mapped = mapStore({
      ...raw,
      brands: [entry('b9', { name: 'Brandy' }, '2025-01-02T00:00:00Z')],
      tastings: [entry('t9', { name: 'Night', date: '2025-03-01T20:00' }, '2025-02-02T00:00:00Z')],
    });
    for (const list of [mapped.distilleries, mapped.brands, mapped.tastings]) {
      expect(list.length).toBeGreaterThan(0);
      expect(list.every(x => x.addedAt?.startsWith('202'))).toBe(true);
    }
    expect([mapped.brands[0]!.addedAt, mapped.tastings[0]!.addedAt]).toEqual(['2025-01-02T00:00:00Z', '2025-02-02T00:00:00Z']);
  });

  it('keeps distilleries without region under their country', () => {
    const paths = getSitemapPaths(store);
    expect(paths).toContain('/distilleries/regionless');
    expect(paths).toContain('/countries/scotland/islay');
  });

  it('handles tastings with many, duplicate and no place links and hides upcoming whiskies', () => {
    const tastings = getTastings(store, now);
    const withRegions = tastings.find(t => t.slug === 'met-regio')!;
    expect(withRegions).toMatchObject({ isUpcoming: true, whiskies: [] });
    expect(withRegions.regions.map(r => r.slug)).toEqual(['islay', 'kentucky']);
    expect(withRegions.countries.map(c => c.slug)).toEqual(['scotland']);
    const without = tastings.find(t => t.slug === '11-cask-finishes')!;
    expect(without.regions).toEqual([]);
    expect(without.countries).toEqual([]);
    expect(without.whiskies.map(w => w.slug)).toEqual(['fake-10-years']);
    expect(getHome(store, now).nextTasting?.slug).toBe('met-regio');
  });

  it('lists a tasting on a country page through its linked region', () => {
    expect(getCountryDetail(store, 'united-states', now)!.tastings.map(t => t.slug)).toEqual(['met-regio']);
    expect(getCountryDetail(store, 'scotland', now)!.tastings.map(t => t.slug)).toEqual(['met-regio']);
    expect(getRegionDetail(store, 'scotland', 'islay', now)!.tastings.map(t => t.slug)).toEqual(['met-regio']);
  });

  it('has no trips without a trips type', () => {
    expect(getHome(store, now).trips).toEqual([]);
  });
});

describe('fetchContentfulStore', () => {
  beforeEach(() => {
    client.getContentTypes.mockReset();
    client.getEntries.mockReset();
  });

  it('does not query content types the space does not have', async () => {
    client.getContentTypes.mockResolvedValue({ items: ['countries', 'regions'].map(id => ({ sys: { id } })) });
    client.getEntries.mockImplementation(async ({ content_type: type }: { content_type: string }) => ({
      items: type === 'countries' ? [entry('c1', { name: 'Scotland' })] : [],
    }));

    const store = await fetchContentfulStore({ spaceId: 's', environment: 'master', accessToken: 't', preview: false });

    expect(client.getEntries.mock.calls.map(([query]) => query.content_type).sort()).toEqual(['countries', 'regions']);
    expect(store.countries.map(c => c.slug)).toEqual(['scotland']);
    expect(store.trips).toEqual([]);
  });
});
