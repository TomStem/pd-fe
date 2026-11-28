import type { Bottler, Brand, ContentStore, Country, Distillery, Region, Tasting, Trip, Whisky } from '#shared/types/content';
import type {
  BottlerRef, BrandDetail, BrandRef, BrandView, CompanyRef, CompanyView, CountryDetail, CountryRef, CountryView, DistilleryBrand, DistilleryDetail, DistilleryRef, DistilleryView, HomeData, RegionDetail, RegionRef,
  RegionView, TastingView, TripView, WhiskyDetail, WhiskyView,
} from '#shared/types/views';
import { isUpcoming } from '../../../shared/utils/events';

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;
const collator = new Intl.Collator('en', { sensitivity: 'base' });
const byName = <T extends { name: string }>(items: T[]) => [...items].sort((a, b) => collator.compare(a.name, b.name));
const uniqueBySlug = <T extends { slug: string }>(items: (T | undefined)[]) => [...new Map(items.filter(isDefined).map(item => [item.slug, item])).values()];
const bySlug = <T extends { slug: string }>(items: T[]) => new Map(items.map(item => [item.slug, item]));

/** Resolves references and reverse lookups over an in-memory content store. */
function createLookup(store: ContentStore, now: Date) {
  const countries = bySlug(store.countries);
  const regions = bySlug(store.regions);
  const distilleries = bySlug(store.distilleries);
  const whiskies = bySlug(store.whiskies);
  const companies = bySlug(store.companies);
  const brands = bySlug(store.brands);
  const bottlers = bySlug(store.bottlers);

  const countryRef = (country: Country): CountryRef => ({ slug: country.slug, name: country.name, flag: country.flag });
  const optionalCountryRef = (slug: string) => {
    const country = countries.get(slug);
    return country && countryRef(country);
  };

  /**
   * Companies that have a page: at least one showable distillery (country known) or a brand with a showable whisky
   * (one with a known distillery). Companies of bottlers only stay hidden. Computed without views to avoid a cycle.
   */
  const pageCompanySlugs = new Set<string>();
  for (const d of store.distilleries) {
    if (d.companySlug && (d.countrySlug ? countries.has(d.countrySlug) : countries.has(regions.get(d.regionSlug ?? '')?.countrySlug ?? ''))) pageCompanySlugs.add(d.companySlug);
  }
  const brandsWithWhisky = new Set(store.whiskies.filter(w => w.brandSlug && w.distillerySlugs.some(s => distilleries.has(s))).map(w => w.brandSlug));
  for (const b of store.brands) {
    if (b.companySlug && brandsWithWhisky.has(b.slug)) pageCompanySlugs.add(b.companySlug);
  }

  const companyRef = (slug?: string): CompanyRef | undefined => {
    const company = slug ? companies.get(slug) : undefined;
    return company && { ...company, hasPage: pageCompanySlugs.has(company.slug) };
  };

  const brandRef = (brand: Brand): BrandRef => ({
    slug: brand.slug,
    name: brand.name,
    logo: brand.logo,
    country: brand.countrySlug ? optionalCountryRef(brand.countrySlug) : undefined,
    company: companyRef(brand.companySlug),
  });

  const bottlerRef = (bottler: Bottler): BottlerRef => ({
    slug: bottler.slug,
    name: bottler.name,
    logo: bottler.logo,
    website: bottler.website,
    founded: bottler.founded,
    country: bottler.countrySlug ? optionalCountryRef(bottler.countrySlug) : undefined,
    company: companyRef(bottler.companySlug),
  });

  const regionRef = (region: Region): RegionRef | undefined => {
    const country = countries.get(region.countrySlug);
    return country && { slug: region.slug, name: region.name, country: countryRef(country) };
  };

  const regionView = (region: Region): RegionView | undefined => {
    const country = countries.get(region.countrySlug);
    return country && {
      ...region,
      country: countryRef(country),
      distilleryCount: store.distilleries.filter(d => d.regionSlug === region.slug).length,
    };
  };

  /** Country and region of an entity; a missing country is taken from its region. */
  const placeOf = ({ countrySlug, regionSlug }: { countrySlug?: string; regionSlug?: string }) => {
    const region = regionSlug ? regions.get(regionSlug) : undefined;
    const country = countries.get(countrySlug ?? region?.countrySlug ?? '');
    return { country: country && countryRef(country), region: region && regionRef(region) };
  };

  const countryView = (country: Country): CountryView => ({
    ...country,
    regionCount: store.regions.filter(r => r.countrySlug === country.slug).length,
    distilleryCount: store.distilleries.filter(d => placeOf(d).country?.slug === country.slug).length,
  });

  /** Brands of the whiskies produced at a distillery, with the number of those whiskies. */
  const brandsOf = (distillery: Distillery): DistilleryBrand[] => {
    const counts = new Map<string, number>();
    for (const w of store.whiskies) {
      if (w.brandSlug && w.distillerySlugs.includes(distillery.slug)) counts.set(w.brandSlug, (counts.get(w.brandSlug) ?? 0) + 1);
    }
    return byName([...counts].flatMap(([slug, whiskyCount]) => {
      const brand = brands.get(slug);
      return brand ? [{ ...brandRef(brand), whiskyCount }] : [];
    }));
  };

  const distilleryView = (distillery: Distillery): DistilleryView | undefined => {
    const { country, region } = placeOf(distillery);
    return country && {
      ...distillery,
      country,
      region,
      company: companyRef(distillery.companySlug),
      brands: brandsOf(distillery),
      whiskyCount: store.whiskies.filter(w => w.distillerySlugs.includes(distillery.slug)).length,
    };
  };

  const distilleryRef = (distillery: Distillery): DistilleryRef => ({ slug: distillery.slug, name: distillery.name, ...placeOf(distillery) });

  const whiskyView = (whisky: Whisky): WhiskyView | undefined => {
    const refs = whisky.distillerySlugs.map(slug => distilleries.get(slug)).filter(isDefined).map(distilleryRef);
    const brand = whisky.brandSlug ? brands.get(whisky.brandSlug) : undefined;
    const bottler = whisky.bottlerSlug ? bottlers.get(whisky.bottlerSlug) : undefined;
    if (!refs.length) return undefined;
    const own = placeOf(whisky);
    const ratings = store.reviews.filter(r => r.whiskySlug === whisky.slug).map(r => r.rating);
    return {
      ...whisky,
      brand: brand && brandRef(brand),
      bottler: bottler && bottlerRef(bottler),
      distilleries: refs,
      isBlend: refs.length > 1,
      countries: uniqueBySlug([own.country, ...refs.map(r => r.country)]),
      regions: uniqueBySlug([own.region, ...refs.map(r => r.region)]),
      reviewCount: ratings.length,
      averageRating: ratings.length ? Math.round(ratings.reduce((sum, r) => sum + r, 0) / ratings.length * 10) / 10 : undefined,
    };
  };

  const brandView = (brand: Brand): BrandView => {
    const own = store.whiskies.filter(w => w.brandSlug === brand.slug);
    const slugs = new Set(own.flatMap(w => w.distillerySlugs));
    return {
      ...brand,
      country: brand.countrySlug ? optionalCountryRef(brand.countrySlug) : undefined,
      company: companyRef(brand.companySlug),
      whiskyCount: own.filter(w => whiskyView(w)).length,
      distilleries: byName(store.distilleries.filter(d => slugs.has(d.slug)).map(distilleryRef)),
    };
  };

  const tastingView = (tasting: Tasting): TastingView => {
    const upcoming = isUpcoming(tasting.date, now);
    const whiskySlugs = upcoming ? [] : tasting.whiskySlugs;
    return {
      ...tasting,
      isUpcoming: upcoming,
      whiskySlugs,
      whiskies: whiskySlugs.map(slug => whiskies.get(slug)).filter(isDefined).map(whiskyView).filter(isDefined),
      countries: [...new Set(tasting.countrySlugs)].map(slug => countries.get(slug)).filter(isDefined).map(countryRef),
      regions: [...new Set(tasting.regionSlugs)].map(slug => regions.get(slug)).filter(isDefined).map(regionRef).filter(isDefined),
    };
  };

  const tripView = (trip: Trip): TripView => ({
    ...trip,
    country: trip.countrySlug ? optionalCountryRef(trip.countrySlug) : undefined,
    regions: trip.regionSlugs.map(slug => regions.get(slug)).filter(isDefined).map(regionRef).filter(isDefined),
    distilleries: trip.distillerySlugs.map(slug => distilleries.get(slug)).filter(isDefined).map(distilleryView).filter(isDefined),
  });

  const tastings = () => [...store.tastings].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).map(tastingView);
  const trips = () => [...store.trips].sort((a, b) => Date.parse(b.startDate) - Date.parse(a.startDate)).map(tripView);

  return { countries, regions, distilleries, whiskies, brands, companies, pageCompanySlugs, regionView, brandView, countryView, distilleryView, whiskyView, tastingView, tripView, tastings, trips };
}

/** Newest first by creation date; undated last, ties by name. */
const latestWhiskies = (whiskies: WhiskyView[], count = 3) =>
  [...whiskies]
    .sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? '') || collator.compare(a.name, b.name))
    .slice(0, count);

export function getHome(store: ContentStore, now = new Date()): HomeData {
  const lookup = createLookup(store, now);
  const tastings = lookup.tastings();
  const withContent = new Set([
    ...store.regions.map(r => r.countrySlug),
    ...store.distilleries.map(d => lookup.distilleryView(d)?.country.slug),
    ...store.whiskies.flatMap(w => lookup.whiskyView(w)?.countries.map(c => c.slug) ?? []),
    ...tastings.flatMap(t => [...t.countries.map(c => c.slug), ...t.regions.map(r => r.country.slug)]),
  ]);
  const nextTasting = tastings.filter(t => t.isUpcoming).at(-1);
  const latestTasting = tastings.find(t => !t.isUpcoming);
  const hero = nextTasting ?? latestTasting;
  const countries = store.countries.filter(c => withContent.has(c.slug));
  return {
    stats: {
      tastings: tastings.length,
      countries: countries.length,
      whiskies: store.whiskies.filter(w => lookup.whiskyView(w)).length,
      distilleries: store.distilleries.filter(d => lookup.distilleryView(d)).length,
      trips: store.trips.length,
    },
    nextTasting,
    latestTasting,
    tastings: tastings.filter(t => t.slug !== hero?.slug).slice(0, 3),
    trips: lookup.trips().slice(0, 2),
    latestWhiskies: latestWhiskies(store.whiskies.map(lookup.whiskyView).filter(isDefined)),
  };
}

export function getCountries(store: ContentStore): CountryView[] {
  return byName(store.countries).map(createLookup(store, new Date()).countryView);
}

export function getCountryDetail(store: ContentStore, slug: string, now = new Date()): CountryDetail | undefined {
  const lookup = createLookup(store, now);
  const country = lookup.countries.get(slug);
  if (!country) return undefined;
  const regions = store.regions.filter(r => r.countrySlug === slug).map(lookup.regionView).filter(isDefined);
  return {
    country: lookup.countryView(country),
    regions,
    distilleries: store.distilleries.flatMap((d) => {
      const view = lookup.distilleryView(d);
      return view?.country.slug === slug ? [view] : [];
    }),
    tastings: lookup.tastings().filter(t => t.countries.some(c => c.slug === slug) || t.regions.some(r => r.country.slug === slug)),
  };
}

export function getRegionDetail(store: ContentStore, countrySlug: string, regionSlug: string, now = new Date()): RegionDetail | undefined {
  const lookup = createLookup(store, now);
  const region = lookup.regions.get(regionSlug);
  if (!region || region.countrySlug !== countrySlug) return undefined;
  const view = lookup.regionView(region);
  if (!view) return undefined;
  return {
    region: view,
    distilleries: store.distilleries.filter(d => d.regionSlug === regionSlug).map(lookup.distilleryView).filter(isDefined),
    tastings: lookup.tastings().filter(t => t.regions.some(r => r.slug === regionSlug)),
    trips: lookup.trips().filter(t => t.regionSlugs.includes(regionSlug)),
  };
}

export function getDistilleries(store: ContentStore): DistilleryView[] {
  return store.distilleries.map(createLookup(store, new Date()).distilleryView).filter(isDefined);
}

export function getDistilleryDetail(store: ContentStore, slug: string, now = new Date()): DistilleryDetail | undefined {
  const lookup = createLookup(store, now);
  const distillery = lookup.distilleries.get(slug);
  const view = distillery && lookup.distilleryView(distillery);
  if (!view) return undefined;
  const whiskies = store.whiskies.filter(w => w.distillerySlugs.includes(slug));
  const whiskySlugs = new Set(whiskies.map(w => w.slug));
  return {
    distillery: view,
    whiskies: whiskies.map(lookup.whiskyView).filter(isDefined),
    tastings: lookup.tastings().filter(t => t.whiskySlugs.some(s => whiskySlugs.has(s))),
    trips: lookup.trips().filter(t => t.distillerySlugs.includes(slug)),
  };
}

export function getWhiskies(store: ContentStore): WhiskyView[] {
  return store.whiskies.map(createLookup(store, new Date()).whiskyView).filter(isDefined);
}

/** Other whiskies of the same brand; without those, the ones that share a distillery. */
function siblingsOf(store: ContentStore, whisky: Whisky): Whisky[] {
  const others = store.whiskies.filter(w => w.slug !== whisky.slug);
  const ofBrand = whisky.brandSlug ? others.filter(w => w.brandSlug === whisky.brandSlug) : [];
  return ofBrand.length ? ofBrand : others.filter(w => w.distillerySlugs.some(slug => whisky.distillerySlugs.includes(slug)));
}

/** Brands with at least one showable whisky, by name. */
export function getBrands(store: ContentStore): BrandView[] {
  const lookup = createLookup(store, new Date());
  return byName(store.brands.map(lookup.brandView).filter(b => b.whiskyCount > 0));
}

export function getBrand(store: ContentStore, slug: string): BrandDetail | undefined {
  const lookup = createLookup(store, new Date());
  const brand = lookup.brands.get(slug);
  const view = brand && lookup.brandView(brand);
  if (!view || !view.whiskyCount) return undefined;
  return {
    brand: view,
    whiskies: store.whiskies.filter(w => w.brandSlug === slug).map(lookup.whiskyView).filter(isDefined),
    distilleries: byName(view.distilleries.map(d => lookup.distilleries.get(d.slug)).filter(isDefined).map(lookup.distilleryView).filter(isDefined)),
  };
}

/** Companies that have a page (see `createLookup`), by name. */
export function getCompanies(store: ContentStore): CompanyView[] {
  const lookup = createLookup(store, new Date());
  const brands = store.brands.map(lookup.brandView).filter(b => b.whiskyCount > 0);
  const distilleries = store.distilleries.map(lookup.distilleryView).filter(isDefined);
  return byName([...lookup.pageCompanySlugs].flatMap((slug) => {
    const company = lookup.companies.get(slug);
    if (!company) return [];
    const ownBrands = byName(brands.filter(b => b.company?.slug === slug));
    const ownDistilleries = byName(distilleries.filter(d => d.company?.slug === slug));
    return [{ ...company, brands: ownBrands, distilleries: ownDistilleries, brandCount: ownBrands.length, distilleryCount: ownDistilleries.length }];
  }));
}

export function getCompany(store: ContentStore, slug: string): CompanyView | undefined {
  return getCompanies(store).find(c => c.slug === slug);
}

export function getWhiskyDetail(store: ContentStore, slug: string, now = new Date()): WhiskyDetail | undefined {
  const lookup = createLookup(store, now);
  const whisky = lookup.whiskies.get(slug);
  const view = whisky && lookup.whiskyView(whisky);
  if (!view) return undefined;
  return {
    whisky: view,
    reviews: store.reviews.filter(r => r.whiskySlug === slug),
    siblings: siblingsOf(store, whisky).map(lookup.whiskyView).filter(isDefined).slice(0, 3),
    tastings: lookup.tastings().filter(t => t.whiskySlugs.includes(slug)),
  };
}

export function getTastings(store: ContentStore, now = new Date()): TastingView[] {
  return createLookup(store, now).tastings();
}

export function getTasting(store: ContentStore, slug: string, now = new Date()): TastingView | undefined {
  const lookup = createLookup(store, now);
  const tasting = store.tastings.find(t => t.slug === slug);
  return tasting && lookup.tastingView(tasting);
}

export function getTrips(store: ContentStore): TripView[] {
  return createLookup(store, new Date()).trips();
}

export function getTrip(store: ContentStore, slug: string): TripView | undefined {
  const lookup = createLookup(store, new Date());
  const trip = store.trips.find(t => t.slug === slug);
  return trip && lookup.tripView(trip);
}

export function getSitemapPaths(store: ContentStore): string[] {
  const countrySlugs = new Set(store.countries.map(c => c.slug));
  const regionPaths = store.regions.filter(r => countrySlugs.has(r.countrySlug)).map(r => `/countries/${r.countrySlug}/${r.slug}`);
  return [
    ...store.tastings.map(t => `/tastings/${t.slug}`),
    ...store.trips.map(t => `/trips/${t.slug}`),
    ...store.countries.map(c => `/countries/${c.slug}`),
    ...regionPaths,
    ...getDistilleries(store).map(d => `/distilleries/${d.slug}`),
    ...getBrands(store).map(b => `/brands/${b.slug}`),
    ...getCompanies(store).map(c => `/companies/${c.slug}`),
    ...getWhiskies(store).map(w => `/whiskies/${w.slug}`),
  ];
}
