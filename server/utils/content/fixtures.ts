import companies from '../../../content/fixtures/companies.json';
import brands from '../../../content/fixtures/brands.json';
import bottlers from '../../../content/fixtures/bottlers.json';
import countries from '../../../content/fixtures/countries.json';
import regions from '../../../content/fixtures/regions.json';
import distilleries from '../../../content/fixtures/distilleries.json';
import whiskies from '../../../content/fixtures/whiskies.json';
import reviews from '../../../content/fixtures/reviews.json';
import tastings from '../../../content/fixtures/tastings.json';
import trips from '../../../content/fixtures/trips.json';
import type { Bottler, Brand, Company, ContentStore, Country, Distillery, Region, Review, Tasting, Trip, Whisky } from '#shared/types/content';
import { htmlToText } from '../../../shared/utils/htmlText';
import { toClubInstant } from '../../../shared/utils/clubTime';
import { plainTextToHtml, teaser } from './text';

type RawTasting = (typeof tastings)[number] & { report?: string };
type RawReview = (typeof reviews)[number] & { description?: string };
type RawDistillery = (typeof distilleries)[number] & { photos?: string[] };
type RawWhisky = (typeof whiskies)[number] & { caskFinish?: string[]; description?: string; summary?: string };

/** Fixture dates are normalised like Contentful ones: offset kept, no offset or date only = Amsterdam time. */
export function loadFixtureStore(): ContentStore {
  return {
    companies: companies.map(c => ({ ...c, description: plainTextToHtml(c.description) })) as Company[],
    brands: brands.map(b => ({ ...b, description: plainTextToHtml(b.description) })) as Brand[],
    bottlers: bottlers.map(b => ({ ...b, description: plainTextToHtml(b.description) })) as Bottler[],
    countries: countries.map(c => ({ ...c, intro: plainTextToHtml(c.intro) })) as Country[],
    regions: regions.map(r => ({ ...r, intro: plainTextToHtml(r.intro) })) as Region[],
    distilleries: distilleries.map((d: RawDistillery) => ({ ...d, photos: d.photos ?? [], story: plainTextToHtml(d.story) })) as Distillery[],
    whiskies: whiskies.map((w: RawWhisky) => ({ ...w, caskFinish: w.caskFinish ?? [], description: w.description && /<[a-z]/i.test(w.description) ? w.description : plainTextToHtml(w.description ?? ''), summary: w.summary ?? teaser(htmlToText(w.description ?? '')), notes: plainTextToHtml(w.notes) })) as Whisky[],
    reviews: reviews.map((r: RawReview) => ({ ...r, description: plainTextToHtml(r.description ?? '') })) as Review[],
    tastings: tastings.map((t: RawTasting) => ({
      ...t,
      date: toClubInstant(t.date),
      description: plainTextToHtml(t.description),
      report: t.report && plainTextToHtml(t.report),
    })) as Tasting[],
    trips: trips.map(t => ({
      ...t,
      startDate: toClubInstant(t.startDate),
      endDate: toClubInstant(t.endDate),
      report: plainTextToHtml(t.report),
    })) as Trip[],
  };
}
