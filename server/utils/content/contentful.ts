import { createClient } from 'contentful';
import { documentToHtmlString } from '@contentful/rich-text-html-renderer';
import { BLOCKS, type Document } from '@contentful/rich-text-types';
import type {
  Bottler, Brand, Company, ContentStore, Country, Distillery, Region, Review, Seo, Tasting, Trip, TripDay, Whisky,
} from '#shared/types/content';
import { toClubInstant } from '../../../shared/utils/clubTime';
import { flagForCountry } from './flags';
import { slugify, teaser } from './text';

export interface ContentfulSource {
  spaceId: string;
  environment: string;
  accessToken: string;
  preview: boolean;
}

type Fields = Record<string, unknown>;

interface Entry {
  sys: { id: string; createdAt?: string };
  fields: Fields;
}

/** Content type ids as in Contentful: note `company` is singular. */
const CONTENT_TYPES = ['company', 'brands', 'bottlers', 'countries', 'regions', 'distilleries', 'whiskies', 'reviews', 'tastings', 'trips'] as const;

type ContentType = (typeof CONTENT_TYPES)[number];
export type RawContent = Record<ContentType, Entry[]>;

type SlugOf = (link: unknown) => string | undefined;

const isString = (value: unknown): value is string => typeof value === 'string';
const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

function fieldsOf(entry: unknown): Fields | undefined {
  return entry && typeof entry === 'object' && 'fields' in entry ? (entry as { fields: Fields }).fields : undefined;
}

const text = (value: unknown, fallback = '') => (isString(value) ? value : fallback);
const optionalText = (value: unknown) => (isString(value) && value.trim() ? value.trim() : undefined);
const optionalNumber = (value: unknown) => (typeof value === 'number' ? value : undefined);
const html = (doc: unknown) => (doc ? documentToHtmlString(doc as Document) : '');
const slugsOf = (links: unknown, slugOf: SlugOf) => (Array.isArray(links) ? links.map(slugOf).filter(isDefined) : []);
const strings = (value: unknown) => (Array.isArray(value) ? value.filter(isString) : []);

const blockTypes = new Set<string>(Object.values(BLOCKS));

function plainText(node: unknown): string {
  const { value, content, nodeType } = (node ?? {}) as { value?: unknown; content?: unknown[]; nodeType?: string };
  if (isString(value)) return value;
  const inner = Array.isArray(content) ? content.map(plainText).join('') : '';
  return nodeType && blockTypes.has(nodeType) ? `${inner} ` : inner;
}

const summaryOf = (f: Fields) => optionalText(f.summary) ?? teaser(plainText(f.description));

function assetUrl(asset: unknown): string | undefined {
  const file = fieldsOf(asset)?.file as { url?: string } | undefined;
  if (!file?.url) return undefined;
  return file.url.startsWith('//') ? `https:${file.url}` : file.url;
}

const assetUrls = (assets: unknown) => (Array.isArray(assets) ? assets.map(assetUrl).filter(isDefined) : []);

function seo(f: Fields): Seo {
  return { seoTitle: optionalText(f.seoTitle), seoDescription: optionalText(f.seoDescription), ogImage: assetUrl(f.ogImage) };
}

function itinerary(value: unknown): TripDay[] {
  if (!Array.isArray(value)) return [];
  return value.map(item => ({
    day: Number(item?.day) || 0,
    title: text(item?.title),
    text: text(item?.text),
  }));
}

const uniq = <T>(items: T[]) => [...new Set(items)];

/** Everything is named `name`; regions used to be `regionName` (the fallback). */
const nameOf = (f: Fields) => optionalText(f.name) ?? optionalText(f.regionName);

/**
 * Slug per entry id: the `slug` field when present, otherwise derived from the name.
 * Explicit slugs claim theirs first, then the oldest entry; later duplicates get a short id fragment.
 */
function assignSlugs(entries: Entry[]): Map<string, string> {
  const candidates = entries
    .flatMap(({ sys, fields }) => {
      const explicit = optionalText(fields.slug);
      const base = explicit ?? slugify(nameOf(fields) ?? '');
      return base ? [{ id: sys.id, createdAt: sys.createdAt ?? '', explicit: explicit !== undefined, base }] : [];
    })
    .sort((a, b) => Number(b.explicit) - Number(a.explicit) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));

  const taken = new Set<string>();
  const slugs = new Map<string, string>();
  for (const { id, base } of candidates) {
    const slug = taken.has(base) ? `${base}-${slugify(id).slice(0, 6)}` : base;
    taken.add(slug);
    slugs.set(id, slug);
  }
  return slugs;
}

const mapCountry = (f: Fields, slug: string): Country => {
  const name = nameOf(f)!;
  return {
    ...seo(f),
    slug,
    name,
    flag: optionalText(f.flag) ?? flagForCountry(name),
    intro: html(f.description),
    summary: summaryOf(f),
    image: assetUrl(f.image),
  };
};

const mapCompany = (f: Fields, slug: string): Company => ({
  slug,
  name: nameOf(f)!,
  logo: assetUrl(f.logo),
  website: optionalText(f.website),
  founded: optionalNumber(f.founded),
  description: html(f.description),
});

/** Brands and bottlers share their shape. */
const mapMaker = (f: Fields, slug: string, addedAt: string | undefined, slugOf: SlugOf, companySlugOf: SlugOf): Brand & Bottler => ({
  slug,
  addedAt,
  name: nameOf(f)!,
  logo: assetUrl(f.logo),
  countrySlug: slugOf(f.country),
  companySlug: companySlugOf(f.company),
  description: html(f.description),
  website: optionalText(f.website),
  founded: optionalNumber(f.founded),
});

const mapRegion = (f: Fields, slug: string, slugOf: SlugOf): Region => ({
  ...seo(f),
  slug,
  name: nameOf(f)!,
  countrySlug: slugOf(f.country) ?? '',
  summary: summaryOf(f),
  intro: html(f.description),
  flavourProfile: strings(f.flavourProfile),
  image: assetUrl(f.image),
});

const mapDistillery = (f: Fields, slug: string, addedAt: string | undefined, slugOf: SlugOf, companySlugOf: SlugOf): Distillery => {
  const { lat, lon } = (f.location ?? {}) as { lat?: unknown; lon?: unknown };
  const photos = assetUrls(f.images);
  return {
    ...seo(f),
    slug,
    addedAt,
    name: nameOf(f)!,
    countrySlug: slugOf(f.country),
    regionSlug: slugOf(f.region),
    town: optionalText(f.town),
    location: typeof lat === 'number' && typeof lon === 'number' ? { lat, lng: lon } : undefined,
    founded: optionalNumber(f.founded),
    summary: summaryOf(f),
    story: html(f.description),
    website: optionalText(f.website),
    companySlug: companySlugOf(f.company),
    // `image` is the legacy field id of `featuredImage`.
    image: assetUrl(f.featuredImage) ?? assetUrl(f.image) ?? photos[0],
    photos,
    visitable: typeof f.visitable === 'boolean' ? f.visitable : undefined,
  };
};

/** `distilleries` is the only source; the old single `distillery` field is not read. Unresolvable links are skipped. */
const distillerySlugsOf = (f: Fields, slugOf: SlugOf) => uniq(slugsOf(f.distilleries, slugOf));

const mapWhisky = (f: Fields, slug: string, addedAt: string | undefined, slugOf: SlugOf, brandSlugOf: SlugOf, bottlerSlugOf: SlugOf): Whisky => ({
  ...seo(f),
  slug,
  name: nameOf(f)!,
  distillerySlugs: distillerySlugsOf(f, slugOf),
  brandSlug: brandSlugOf(f.brand),
  bottlerSlug: bottlerSlugOf(f.bottler),
  countrySlug: slugOf(f.country),
  regionSlug: slugOf(f.region),
  age: optionalNumber(f.age),
  isNas: f.isNas === true,
  abv: optionalNumber(f.alcoholPercentage),
  casks: strings(f.cask),
  caskFinish: strings(f.caskFinish),
  description: html(f.description),
  summary: summaryOf(f),
  notes: html(f.notes),
  image: assetUrl(f.image),
  addedAt,
});

function mapReview({ sys, fields: f }: Entry, slugOf: SlugOf): Review[] {
  const whiskySlug = slugOf(f.whisky);
  const rating = optionalNumber(f.rating);
  const title = optionalText(f.title);
  if (!whiskySlug || rating === undefined || !title) return [];
  return [{ id: sys.id, title, rating: Math.min(5, Math.max(1, Math.round(rating))), description: html(f.description), whiskySlug }];
}

const mapTasting = (f: Fields, slug: string, addedAt: string | undefined, slugOf: SlugOf): Tasting => {
  const photos = assetUrls(f.images);
  return {
    ...seo(f),
    slug,
    addedAt,
    title: nameOf(f)!,
    number: optionalNumber(f.tastingId),
    date: toClubInstant(text(f.date)),
    location: optionalText(f.location),
    whiskySlugs: slugsOf(f.whiskies, slugOf),
    countrySlugs: slugsOf(f.countries, slugOf),
    regionSlugs: slugsOf(f.regions, slugOf),
    summary: summaryOf(f),
    description: html(f.description),
    report: f.report ? html(f.report) : undefined,
    photos,
    image: assetUrl(f.featuredImage) ?? photos[0],
  };
};

const mapTrip = (f: Fields, slug: string, slugOf: SlugOf): Trip => {
  // `photos` is the legacy field id of `images`.
  const photos = assetUrls(Array.isArray(f.images) ? f.images : f.photos);
  const startDate = toClubInstant(text(f.startDate));
  return {
    ...seo(f),
    slug,
    title: nameOf(f)!,
    startDate,
    endDate: toClubInstant(text(f.endDate)) || startDate,
    countrySlug: slugOf(f.country),
    regionSlugs: slugsOf(f.regions, slugOf),
    distillerySlugs: slugsOf(f.distilleries, slugOf),
    itinerary: itinerary(f.itinerary),
    summary: optionalText(f.summary),
    report: html(f.report),
    photos,
    // The featured image is the cover; without one the first gallery photo.
    image: assetUrl(f.featuredImage) ?? photos[0],
  };
};

/** Maps raw Contentful entries onto the domain; entries that cannot be shown (no name, no date) are skipped. */
export function mapStore(raw: RawContent): ContentStore {
  const slugs = new Map<string, string>();
  for (const type of CONTENT_TYPES) assignSlugs(raw[type]).forEach((slug, id) => slugs.set(id, slug));
  const idOf = (link: unknown) => (link as Partial<Entry> | undefined)?.sys?.id ?? '';
  const slugOf: SlugOf = link => slugs.get(idOf(link));
  /** Resolves links by sys id, but only to entries of one content type: a link to anything else (or to a missing entry) yields nothing. */
  const slugOfType = (type: ContentType): SlugOf => {
    const ids = new Set(raw[type].map(entry => entry.sys.id));
    return link => (ids.has(idOf(link)) ? slugOf(link) : undefined);
  };
  const companySlugOf = slugOfType('company');

  const mapAll = <T>(type: ContentType, mapper: (fields: Fields, slug: string, createdAt?: string) => T) =>
    raw[type].flatMap(({ sys, fields }) => {
      const slug = slugs.get(sys.id);
      return slug ? [mapper(fields, slug, sys.createdAt)] : [];
    });

  return {
    companies: mapAll('company', mapCompany),
    brands: mapAll('brands', (f, slug, createdAt) => mapMaker(f, slug, createdAt, slugOf, companySlugOf)),
    bottlers: mapAll('bottlers', (f, slug, createdAt) => mapMaker(f, slug, createdAt, slugOf, companySlugOf)),
    countries: mapAll('countries', mapCountry),
    regions: mapAll('regions', (f, slug) => mapRegion(f, slug, slugOf)),
    distilleries: mapAll('distilleries', (f, slug, createdAt) => mapDistillery(f, slug, createdAt, slugOf, companySlugOf)),
    whiskies: mapAll('whiskies', (f, slug, createdAt) => mapWhisky(f, slug, createdAt, slugOf, slugOfType('brands'), slugOfType('bottlers'))),
    reviews: raw.reviews.flatMap(entry => mapReview(entry, slugOf)),
    tastings: mapAll('tastings', (f, slug, createdAt) => mapTasting(f, slug, createdAt, slugOf)).filter(t => t.date),
    trips: mapAll('trips', (f, slug) => mapTrip(f, slug, slugOf)).filter(t => t.startDate),
  };
}

export async function fetchContentfulStore(source: ContentfulSource): Promise<ContentStore> {
  const client = createClient({
    space: source.spaceId,
    environment: source.environment,
    accessToken: source.accessToken,
    host: source.preview ? 'preview.contentful.com' : 'cdn.contentful.com',
  }).withoutUnresolvableLinks;

  // Querying a content type that does not exist is an error, so only ask for the ones the space has.
  const existing = new Set((await client.getContentTypes()).items.map(type => type.sys.id));

  async function load(type: ContentType): Promise<Entry[]> {
    if (!existing.has(type)) return [];
    const { items } = await client.getEntries({ content_type: type, include: 1, limit: 1000 });
    return items as unknown as Entry[];
  }

  const entries = await Promise.all(CONTENT_TYPES.map(load));
  return mapStore(Object.fromEntries(CONTENT_TYPES.map((type, index) => [type, entries[index]])) as RawContent);
}
