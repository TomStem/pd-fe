/**
 * Domain model, independent of Contentful's raw entry shape.
 * References between entities are expressed as slugs. Fields documented as HTML
 * are rendered server-side (Contentful rich text or plain fixture text).
 */

export interface Seo {
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
}

export interface Country extends Seo {
  slug: string;
  name: string;
  flag?: string;
  /** HTML, empty when the country has no description. */
  intro: string;
  summary?: string;
  image?: string;
}

export interface Region extends Seo {
  slug: string;
  name: string;
  countrySlug: string;
  summary?: string;
  /** HTML, empty when the region has no description. */
  intro: string;
  flavourProfile: string[];
  image?: string;
}

/** The big global group (Suntory, Diageo, …) behind brands, bottlers and distilleries. Has no page of its own. */
export interface Company {
  slug: string;
  name: string;
  logo?: string;
  website?: string;
  founded?: number;
  /** HTML, empty when the company has no description. */
  description: string;
}

/** The label a whisky is sold under (Yamazaki, Glenmorangie); a brand belongs to at most one company. */
export interface Brand {
  slug: string;
  name: string;
  logo?: string;
  countrySlug?: string;
  companySlug?: string;
  /** HTML, empty when the brand has no description. */
  description: string;
  website?: string;
  founded?: number;
  /** ISO creation date of the entry (Contentful `sys.createdAt`); entries without one sort last when sorting by "added". */
  addedAt?: string;
}

/** An independent bottler; same shape as a brand, but only shown on the whisky for now. */
export type Bottler = Brand;

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Distillery extends Seo {
  slug: string;
  name: string;
  /** ISO creation date of the entry (Contentful `sys.createdAt`); entries without one sort last when sorting by "added". */
  addedAt?: string;
  /** Falls back to the country of the region when missing. */
  countrySlug?: string;
  regionSlug?: string;
  town?: string;
  location?: Coordinates;
  founded?: number;
  summary?: string;
  /** HTML, empty when the distillery has no description. */
  story: string;
  website?: string;
  companySlug?: string;
  /** Cover: the featured image, otherwise the first gallery photo. */
  image?: string;
  /** Gallery. */
  photos: string[];
  visitable?: boolean;
}

export interface Whisky extends Seo {
  slug: string;
  name: string;
  /** A blend has more than one; a whisky without any resolvable distillery cannot be shown. */
  distillerySlugs: string[];
  /** Only set when the linked entry is a published brand. */
  brandSlug?: string;
  bottlerSlug?: string;
  age?: number;
  /** No age statement; shown instead of an age. */
  isNas: boolean;
  abv?: number;
  casks: string[];
  /** Finishing casks; works like `casks`. */
  caskFinish: string[];
  /** HTML intro about the whisky itself (Contentful `description`), empty when missing. Not the tasting notes. */
  description: string;
  /** Short plain-text teaser of the description (or `summary` when set); for meta tags. */
  summary?: string;
  /** HTML, empty when the whisky has no notes. */
  notes: string;
  /** Own country and region; those of the distilleries are added when shown. */
  countrySlug?: string;
  regionSlug?: string;
  image?: string;
  /** ISO creation date of the entry (Contentful `sys.createdAt`); a whisky without one sorts last in "latest". */
  addedAt?: string;
}

export interface Review {
  id: string;
  title: string;
  /** 1 to 5 */
  rating: number;
  /** HTML, empty when the review has no text. */
  description: string;
  whiskySlug: string;
}

export interface Tasting extends Seo {
  slug: string;
  /** ISO creation date of the entry (Contentful `sys.createdAt`); entries without one sort last when sorting by "added". */
  addedAt?: string;
  /** Clean title, without the number (see `number`). */
  title: string;
  /** Running number of the tasting (Contentful `tastingId`): #19. */
  number?: number;
  /** ISO instant (`2026-11-14T16:00:00.000Z`), normalised from Amsterdam wall-clock time by `toClubInstant`. Upcoming vs. past is derived from this. */
  date: string;
  location?: string;
  /** Only shared after the tasting has taken place; stripped from upcoming tastings in the content layer. */
  whiskySlugs: string[];
  /** Countries and regions the theme is about; none, one or many. */
  countrySlugs: string[];
  regionSlugs: string[];
  summary?: string;
  /** HTML, empty when the tasting has no description. */
  description: string;
  /** HTML */
  report?: string;
  /** Gallery. */
  photos: string[];
  /** Cover: the featured image, otherwise the first photo. */
  image?: string;
}

export interface TripDay {
  day: number;
  title: string;
  text: string;
}

export interface Trip extends Seo {
  slug: string;
  title: string;
  /** ISO instant of the start of that day in Amsterdam; format it with the helpers in `format.ts`. */
  startDate: string;
  /** Same, for the last day (inclusive). */
  endDate: string;
  countrySlug?: string;
  regionSlugs: string[];
  distillerySlugs: string[];
  /** Optional day-by-day report. */
  itinerary: TripDay[];
  summary?: string;
  /** HTML */
  report: string;
  photos: string[];
  /** First photo. */
  image?: string;
}

export interface ContentStore {
  companies: Company[];
  brands: Brand[];
  bottlers: Bottler[];
  countries: Country[];
  regions: Region[];
  distilleries: Distillery[];
  whiskies: Whisky[];
  reviews: Review[];
  tastings: Tasting[];
  trips: Trip[];
}
