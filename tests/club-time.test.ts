import { describe, expect, it } from 'vitest';
import { CLUB_TIME_ZONE, clubYear, toClubInstant } from '../shared/utils/clubTime';
import { isUpcoming } from '../shared/utils/events';
import { formatDayMonth, formatTime, formatYear, tripLength } from '../app/utils/format';
import { tastingHeading, tastingNumber } from '../app/utils/tastingHeading';

describe('toClubInstant', () => {
  it('keeps an input with offset or Z as it is', () => {
    expect(toClubInstant('2026-11-14T17:00+01:00')).toBe('2026-11-14T16:00:00.000Z');
    expect(toClubInstant('2026-11-14T17:00:30.500-05:00')).toBe('2026-11-14T22:00:30.000Z');
    expect(toClubInstant('2026-11-14T17:00:00Z')).toBe('2026-11-14T17:00:00.000Z');
    expect(toClubInstant('2026-11-14T17:00+0100')).toBe('2026-11-14T16:00:00.000Z');
    expect(toClubInstant('2026-11-14T17:00+01')).toBe('2026-11-14T16:00:00.000Z');
  });

  it('reads a naive time as Amsterdam wall-clock time: +01:00 in winter, +02:00 in summer', () => {
    expect(CLUB_TIME_ZONE).toBe('Europe/Amsterdam');
    expect(toClubInstant('2026-11-14T17:00')).toBe('2026-11-14T16:00:00.000Z');
    expect(toClubInstant('2026-07-04T20:15')).toBe('2026-07-04T18:15:00.000Z');
    expect(toClubInstant('2026-07-04 20:15:10')).toBe('2026-07-04T18:15:10.000Z');
  });

  it('reads a date without time as midnight in Amsterdam', () => {
    expect(toClubInstant('2026-09-12')).toBe('2026-09-11T22:00:00.000Z');
    expect(toClubInstant('2026-12-12')).toBe('2026-12-11T23:00:00.000Z');
  });

  it('switches offset on the clock-change days', () => {
    // 2026-03-29: 02:00 → 03:00; 2026-10-25: 03:00 → 02:00
    expect(toClubInstant('2026-03-29T01:59')).toBe('2026-03-29T00:59:00.000Z');
    expect(toClubInstant('2026-03-29T03:00')).toBe('2026-03-29T01:00:00.000Z');
    expect(toClubInstant('2026-03-29T20:00')).toBe('2026-03-29T18:00:00.000Z');
    expect(toClubInstant('2026-10-25T01:59')).toBe('2026-10-24T23:59:00.000Z');
    expect(toClubInstant('2026-10-25T03:00')).toBe('2026-10-25T02:00:00.000Z');
    expect(toClubInstant('2026-10-25T20:00')).toBe('2026-10-25T19:00:00.000Z');
    expect(toClubInstant('2026-03-29')).toBe('2026-03-28T23:00:00.000Z');
    expect(toClubInstant('2026-10-25')).toBe('2026-10-24T22:00:00.000Z');
  });

  it('moves a time that does not exist forward and takes the first of a time that occurs twice', () => {
    // 02:30 on 2026-03-29 is skipped: read with the winter offset, so it becomes 03:30 summer time.
    expect(toClubInstant('2026-03-29T02:30')).toBe('2026-03-29T01:30:00.000Z');
    expect(formatTime('2026-03-29T01:30:00.000Z')).toBe('03:30');
    // 02:30 on 2026-10-25 happens twice: the first one (summer time, +02:00).
    expect(toClubInstant('2026-10-25T02:30')).toBe('2026-10-25T00:30:00.000Z');
  });

  it('returns an empty string for anything that is not a date', () => {
    for (const input of ['', 'soon', '2026-13-01', '2026-02-30', '2026-11-14T25:00', '14-11-2026']) expect(toClubInstant(input)).toBe('');
  });
});

describe('club time zone in formatting', () => {
  it('formats in Amsterdam whatever the zone of the runtime', () => {
    const instant = toClubInstant('2026-11-14T17:00');
    expect(formatDayMonth(instant)).toBe('14 Nov');
    expect(formatTime(instant)).toBe('17:00');
    expect(formatTime(toClubInstant('2026-07-04T20:15'))).toBe('20:15');
  });

  it('says the Amsterdam year around New Year', () => {
    const lateEve = toClubInstant('2026-12-31T23:30');
    expect(lateEve).toBe('2026-12-31T22:30:00.000Z');
    expect(formatYear(lateEve)).toBe('2026');
    const earlyNewYear = toClubInstant('2027-01-01T00:30');
    expect(earlyNewYear).toBe('2026-12-31T23:30:00.000Z');
    expect(formatYear(earlyNewYear)).toBe('2027');
    expect(clubYear(new Date('2026-12-31T23:30:00Z'))).toBe(2027);
    expect(clubYear(new Date('2026-12-31T22:59:00Z'))).toBe(2026);
  });

  it('counts trip days across a clock change', () => {
    expect(tripLength(toClubInstant('2026-03-28'), toClubInstant('2026-03-30'))).toBe(3);
    expect(tripLength(toClubInstant('2026-10-24'), toClubInstant('2026-10-26'))).toBe(3);
    expect(tripLength(toClubInstant('2026-06-06'), toClubInstant('2026-06-06'))).toBe(1);
  });
});

describe('isUpcoming around the start time', () => {
  const start = toClubInstant('2026-11-14T17:00');

  it('is upcoming until the start moment has passed', () => {
    expect(isUpcoming(start, new Date('2026-11-14T15:59:59Z'))).toBe(true);
    expect(isUpcoming(start, new Date('2026-11-14T16:00:00Z'))).toBe(true);
    expect(isUpcoming(start, new Date('2026-11-14T16:00:01Z'))).toBe(false);
  });

  it('also accepts a naive time, read as Amsterdam time', () => {
    expect(isUpcoming('2026-11-14T17:00', new Date('2026-11-14T15:59:00Z'))).toBe(true);
    expect(isUpcoming('2026-11-14T17:00', new Date('2026-11-14T16:01:00Z'))).toBe(false);
  });
});

describe('tasting heading', () => {
  it('puts the number in front of the title for running text', () => {
    expect(tastingNumber({ number: 19 })).toBe('#19');
    expect(tastingNumber({ number: undefined })).toBeUndefined();
    expect(tastingHeading({ number: 19, title: 'Spice It Up' })).toBe('#19 Spice It Up');
    expect(tastingHeading({ number: 0, title: 'Zero' })).toBe('#0 Zero');
    expect(tastingHeading({ number: undefined, title: 'Spice It Up' })).toBe('Spice It Up');
  });
});
