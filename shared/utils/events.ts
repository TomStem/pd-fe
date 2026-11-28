import { toClubInstant } from './clubTime';

/** An event counts as upcoming until its start moment has passed; `start` is anything `toClubInstant` accepts. */
export function isUpcoming(start: string, now: Date = new Date()): boolean {
  return Date.parse(toClubInstant(start)) >= now.getTime();
}
