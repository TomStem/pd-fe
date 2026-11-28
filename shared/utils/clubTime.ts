/**
 * The club lives in one time zone: every date and time in Contentful is the wall-clock time in Amsterdam,
 * and everything is shown in it, whatever the zone of the server (UTC on Vercel) or the visitor.
 * Without dependencies: the zone offset is calculated with Intl.
 */
export const CLUB_TIME_ZONE = 'Europe/Amsterdam';

const zoneParts = new Intl.DateTimeFormat('en-US', {
  timeZone: CLUB_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Offset of the club zone from UTC in milliseconds at a given instant (+1 h in winter, +2 h in summer). */
function zoneOffset(instant: number): number {
  const part = Object.fromEntries(zoneParts.formatToParts(new Date(instant)).map(p => [p.type, Number(p.value)]));
  const wallAsUtc = Date.UTC(part.year!, part.month! - 1, part.day, part.hour, part.minute, part.second);
  return wallAsUtc - Math.floor(instant / 1000) * 1000;
}

const INPUT = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i;

/**
 * Normalises a Contentful date to an absolute ISO instant (`2026-11-14T16:00:00.000Z`); '' when it is not a date.
 *
 * - with an offset or Z (`2026-11-14T17:00+01:00`): that instant, as is;
 * - without offset (`2026-11-14T17:00`, "date & time without timezone"): the wall-clock time in Amsterdam, DST-correct;
 * - date only (`2026-09-12`): midnight in Amsterdam.
 *
 * Edge cases around the clock changes (naive input only):
 * - a time that does not exist (02:30 on 2026-03-29, skipped) is read with the winter offset, so it becomes 03:30;
 * - a time that occurs twice (02:30 on 2026-10-25) is read as the first occurrence, the summer time (+02:00).
 */
export function toClubInstant(input: string): string {
  const match = INPUT.exec(input.trim());
  if (!match) return '';
  const [, y, mo, d, h = '0', mi = '0', s = '0', offset] = match;
  const wall = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  if (Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || new Date(wall).getUTCDate() !== Number(d) || Number(h) > 23 || Number(mi) > 59 || Number(s) > 59) return '';

  let instant: number;
  if (offset) {
    const [, sign, hours, minutes = '00'] = /^([+-])(\d{2}):?(\d{2})?$/.exec(offset) ?? [];
    instant = sign ? wall - (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) * 60_000 : wall;
  }
  else {
    const day = 86_400_000;
    const before = zoneOffset(wall - day);
    const after = zoneOffset(wall + day);
    // An offset is valid when the zone really has it at the instant it produces; a gap has none, an overlap has two.
    const valid = [...new Set([before, after])].filter(candidate => zoneOffset(wall - candidate) === candidate);
    instant = wall - (valid.length ? Math.max(...valid) : before);
  }
  return new Date(instant).toISOString();
}

/** The year it currently is in the club zone (not that of the server or browser). */
export const clubYear = (now: Date = new Date()): number =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: CLUB_TIME_ZONE, year: 'numeric' }).format(now));
