type Numbered = Pick<TastingView, 'number'>;

/** "#19", or nothing for a tasting without a number. */
export const tastingNumber = ({ number }: Numbered): string | undefined => (number === undefined ? undefined : `#${number}`);

/**
 * The full name of a tasting in running text: "#19 Spice It Up". Used wherever the title appears as plain text
 * (browser/og title, breadcrumbs, image alts, JSON-LD); the visual design of the number lives in TastingNumber.vue.
 */
export const tastingHeading = (tasting: Numbered & Pick<TastingView, 'title'>): string =>
  [tastingNumber(tasting), tasting.title].filter(Boolean).join(' ');
