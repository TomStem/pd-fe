/**
 * Breadcrumbs follow the path the visitor took. Every page keeps a "trail" (the crumbs ending in the page itself) per
 * browser history entry; the next page builds its trail from that of the page it was reached from. Pure logic only:
 * `useBreadcrumbTrail` wires it to the router and to sessionStorage.
 */
export interface Crumb {
  label: string;
  /** Full path including the query, so a list crumb returns to the same filters. */
  path: string;
}

/** Most crumbs we keep; longer trails keep the first and the newest ones. */
export const MAX_TRAIL = 12;

/** List pages: arriving there resets the trail to just that section. */
export const SECTIONS: Record<string, string> = {
  '/tastings': 'Tastings',
  '/trips': 'Trips',
  '/countries': 'Countries',
  '/distilleries': 'Distilleries',
  '/brands': 'Brands',
  '/whiskies': 'Whiskies',
};

export const pathnameOf = (path: string) => path.split(/[?#]/)[0]!.replace(/(.)\/$/, '$1');

/** The trail of a list page (`/distilleries?country=scotland` → `Distilleries`), or undefined for any other path. */
export function sectionTrail(fullPath: string): Crumb[] | undefined {
  const label = SECTIONS[pathnameOf(fullPath)];
  return label ? [{ label, path: fullPath }] : undefined;
}

function capTrail(trail: Crumb[]): Crumb[] {
  return trail.length > MAX_TRAIL ? [trail[0]!, ...trail.slice(trail.length - (MAX_TRAIL - 1))] : trail;
}

/**
 * The trail of a page reached from a page with trail `prev`. `defaults` is the canonical trail (its last crumb is the
 * page itself); it is used when there is no previous trail (direct visit, shared link, a page without a trail such as
 * the home page).
 * - the page is already in `prev` → cut back to it (a loop, like going back);
 * - otherwise it is appended. A lone Home crumb (company pages have no index) is dropped when appending.
 */
export function extendTrail(prev: Crumb[] | undefined, defaults: Crumb[]): Crumb[] {
  const current = defaults[defaults.length - 1]!;
  if (!prev?.length) return defaults;
  const at = prev.findIndex(c => pathnameOf(c.path) === pathnameOf(current.path));
  if (at >= 0) return [...prev.slice(0, at), current];
  const base = pathnameOf(prev[0]!.path) === '/' ? prev.slice(1) : prev;
  return capTrail([...base, current]);
}

export interface TrailStore {
  get: (key: string) => Crumb[] | undefined;
  set: (key: string, trail: Crumb[]) => void;
}

/** Trails per history entry in a Storage-like object (sessionStorage); the oldest entries go when `cap` is exceeded. */
export function createTrailStore(storage: Pick<Storage, 'getItem' | 'setItem'>, cap = 60, name = 'pd-trails'): TrailStore {
  const read = (): Map<string, Crumb[]> => {
    try {
      const data = JSON.parse(storage.getItem(name) ?? '[]');
      return new Map(Array.isArray(data) ? data : []);
    }
    catch { return new Map(); }
  };
  return {
    get: key => read().get(key),
    set: (key, trail) => {
      const all = read();
      all.delete(key);
      all.set(key, trail);
      const kept = [...all].slice(-cap);
      try {
        storage.setItem(name, JSON.stringify(kept));
      }
      catch { /* storage full or blocked: the default trail is used instead */ }
    },
  };
}

export type NavigationKind = 'hydrate' | 'push' | 'pop';

export interface TrailNavigation {
  kind: NavigationKind;
  /** History entry of this page and of the page we came from (push only). */
  key: string;
  prevKey?: string;
}

/**
 * The trail to show on arrival, and store under `nav.key`.
 * - first load or refresh (`hydrate`) and Back/Forward (`pop`): what was stored for this history entry, else the default;
 * - a link click (`push`): extended from the trail of the page we came from.
 */
export function resolveTrail(store: TrailStore, nav: TrailNavigation, defaults: Crumb[]): Crumb[] {
  const trail = nav.kind === 'push'
    ? extendTrail(nav.prevKey ? store.get(nav.prevKey) : undefined, defaults)
    : store.get(nav.key) ?? defaults;
  // The page itself always carries its current label and path.
  const own = defaults[defaults.length - 1]!;
  const resolved = [...trail.slice(0, -1), own];
  store.set(nav.key, resolved);
  return resolved;
}

export interface CrumbSlot {
  crumb?: Crumb;
  /** Only shown from `md` up (`desktop`) or only below it (`mobile`); always shown when undefined. */
  only?: 'desktop' | 'mobile';
}

/**
 * Collapses a long trail into first … last two. Desktop collapses from 5 crumbs, mobile from 4; a slot without a crumb is
 * the non-link "…". A trail of exactly 4 crumbs is therefore complete on desktop and collapsed on mobile.
 */
export function collapseTrail(trail: Crumb[]): CrumbSlot[] {
  const n = trail.length;
  if (n <= 3) return trail.map(crumb => ({ crumb }));
  const first = { crumb: trail[0]! };
  const last = trail.slice(-2).map(crumb => ({ crumb }));
  if (n === 4) return [first, { crumb: trail[1]!, only: 'desktop' }, { only: 'mobile' }, ...last];
  return [first, {}, ...last];
}
