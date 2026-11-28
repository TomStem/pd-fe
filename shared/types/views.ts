import type { Bottler, Brand, Company, Country, Distillery, Region, Review, Tasting, Trip, Whisky } from './content';

/** API response shapes: domain entities with their references resolved and reverse lookups added. */

export type CountryRef = Pick<Country, 'slug' | 'name' | 'flag'>;

/** Company as embedded in other views; `description` is HTML. `hasPage`: the company has a page (see `getCompany`), so it may be linked. */
export type CompanyRef = Company & { hasPage: boolean };

/** A brand as embedded in other views (whisky, distillery). */
export interface BrandRef {
  slug: string;
  name: string;
  logo?: string;
  country?: CountryRef;
  company?: CompanyRef;
}

/** A bottler as embedded in a whisky. No pages yet. */
export type BottlerRef = Omit<Bottler, 'countrySlug' | 'companySlug' | 'description'> & {
  country?: CountryRef;
  company?: CompanyRef;
};

/** A brand of whiskies produced (partly) at a distillery, with how many of those whiskies there are. */
export interface DistilleryBrand extends BrandRef {
  whiskyCount: number;
}

export interface RegionRef {
  slug: string;
  name: string;
  country: CountryRef;
}

export interface CountryView extends Country {
  regionCount: number;
  distilleryCount: number;
}

export interface RegionView extends Region {
  country: CountryRef;
  distilleryCount: number;
}

export interface DistilleryView extends Distillery {
  country: CountryRef;
  region?: RegionRef;
  company?: CompanyRef;
  /** Brands of the whiskies produced here, derived via the whiskies; without duplicates, by name. */
  brands: DistilleryBrand[];
  whiskyCount: number;
}

/** A brand with everything a brand page needs; `description` is HTML. */
export interface BrandView extends Brand {
  country?: CountryRef;
  company?: CompanyRef;
  whiskyCount: number;
  /** Distilleries that produce its whiskies, derived via the whiskies; without duplicates, by name. */
  distilleries: DistilleryRef[];
}

/** A company with its showable brands and distilleries; `description` is HTML. */
export interface CompanyView extends Company {
  brands: BrandView[];
  distilleries: DistilleryView[];
  brandCount: number;
  distilleryCount: number;
}

export interface DistilleryRef {
  slug: string;
  name: string;
  country?: CountryRef;
  region?: RegionRef;
}

export interface WhiskyView extends Whisky {
  /** The brand it is sold under; absent when it has none. */
  brand?: BrandRef;
  bottler?: BottlerRef;
  distilleries: DistilleryRef[];
  /** More than one distillery. */
  isBlend: boolean;
  /** Own country and those of the distilleries, without duplicates. */
  countries: CountryRef[];
  /** Own region and those of the distilleries, without duplicates. */
  regions: RegionRef[];
  reviewCount: number;
  /** Rounded to one decimal; absent without reviews. */
  averageRating?: number;
}

export interface TastingView extends Tasting {
  isUpcoming: boolean;
  whiskies: WhiskyView[];
  /** Explicitly linked countries, without duplicates. */
  countries: CountryRef[];
  /** Linked regions, without duplicates. */
  regions: RegionRef[];
}

export interface TripView extends Trip {
  country?: CountryRef;
  regions: RegionRef[];
  distilleries: DistilleryView[];
}

export interface HomeStats {
  tastings: number;
  countries: number;
  whiskies: number;
  distilleries: number;
  trips: number;
}

export interface HomeData {
  stats: HomeStats;
  nextTasting?: TastingView;
  latestTasting?: TastingView;
  tastings: TastingView[];
  trips: TripView[];
  latestWhiskies: WhiskyView[];
}

export interface CountryDetail {
  country: CountryView;
  regions: RegionView[];
  distilleries: DistilleryView[];
  tastings: TastingView[];
}

export interface RegionDetail {
  region: RegionView;
  distilleries: DistilleryView[];
  tastings: TastingView[];
  trips: TripView[];
}

export interface DistilleryDetail {
  distillery: DistilleryView;
  whiskies: WhiskyView[];
  tastings: TastingView[];
  trips: TripView[];
}

export interface BrandDetail {
  brand: BrandView;
  whiskies: WhiskyView[];
  /** The distilleries behind the brand as full views (for cards), by name. */
  distilleries: DistilleryView[];
}

export interface WhiskyDetail {
  whisky: WhiskyView;
  reviews: Review[];
  siblings: WhiskyView[];
  tastings: TastingView[];
}

export interface TastingDetail {
  tasting: TastingView;
}

export interface TripDetail {
  trip: TripView;
}
