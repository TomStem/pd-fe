/**
 * Breadcrumbs for a detail page: the path the visitor took (see `app/utils/breadcrumbTrail.ts`).
 * `defaults` is the canonical trail, ending in the page itself (`{ label, path }`; the last `path` is ignored: it is
 * always the current route). The server renders the default (also for the JSON-LD BreadcrumbList, so SEO stays stable);
 * the browser swaps in the stored trail after hydration, or straight away when the page is reached by a link click.
 * A hard refresh restores the trail stored for that history entry (sessionStorage), else shows the default.
 */
const nav: { currentKey?: string; prevKey?: string; kind: NavigationKind } = { kind: 'hydrate' };
let store: TrailStore | undefined;

const entryKey = (fullPath: string) => `${window.history.state?.position ?? 0}|${fullPath}`;
const trailStore = () => (store ??= createTrailStore(window.sessionStorage));

/** Called once by the client plugin: remembers which history entry we came from and whether it was Back/Forward. */
export function trackTrailNavigation(router: ReturnType<typeof useRouter>) {
  let popped = false;
  window.addEventListener('popstate', () => {
    popped = true;
  });
  nav.currentKey = entryKey(router.currentRoute.value.fullPath);
  router.afterEach((to) => {
    nav.prevKey = nav.currentKey;
    nav.currentKey = entryKey(to.fullPath);
    nav.kind = popped ? 'pop' : 'push';
    popped = false;
  });
}

function navigationFor(route: { fullPath: string }, hydrating: boolean): TrailNavigation {
  const key = entryKey(route.fullPath);
  // Only trust the tracked navigation when it is the one that led to this page.
  const tracked = !hydrating && nav.currentKey === key;
  return tracked ? { kind: nav.kind, key, prevKey: nav.prevKey } : { kind: 'hydrate', key };
}

function useTrailJsonLd(defaults: Crumb[]) {
  const siteUrl = useSiteConfig().url;
  useHead({
    script: [{
      type: 'application/ld+json',
      innerHTML: () => JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': defaults.map((c, i) => ({ '@type': 'ListItem', 'position': i + 1, 'name': c.label, 'item': `${siteUrl}${pathnameOf(c.path)}` })),
      }).replace(/</g, '\\u003c'),
    }],
  });
}

export function useBreadcrumbTrail(defaults: Crumb[]) {
  const route = useRoute();
  const nuxtApp = useNuxtApp();
  const own = { ...defaults[defaults.length - 1]!, path: route.fullPath };
  // Canonical paths for the default trail: the page itself has no query to keep.
  const canonical = [...defaults.slice(0, -1), { ...own, path: route.path }];
  const trail = ref<Crumb[]>([...defaults.slice(0, -1), own]);
  useTrailJsonLd(canonical);

  if (import.meta.client) {
    const hydrating = nuxtApp.isHydrating;
    const resolve = () => resolveTrail(trailStore(), navigationFor(route, hydrating), trail.value);
    if (hydrating) {
      onMounted(() => {
        trail.value = resolve();
      });
    }
    else trail.value = resolve();
  }
  // Every crumb but the current page links to its path.
  return computed(() => trail.value.map((c, i) => (i < trail.value.length - 1 ? { label: c.label, to: c.path } : { label: c.label })));
}

/** List pages (/distilleries, …): the trail is the list itself, with the filters of the moment as its path. */
export function useSectionTrail() {
  if (!import.meta.client) return;
  const route = useRoute();
  watch(() => route.fullPath, (fullPath) => {
    const trail = sectionTrail(fullPath);
    if (trail) trailStore().set(entryKey(fullPath), trail);
  }, { immediate: true });
}
