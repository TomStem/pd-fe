<script setup lang="ts">
const route = useRoute();
const data = await useContentFetch<BrandDetail>(`/api/brands/${route.params.slug}`);
const brand = computed(() => data.value.brand);
const company = computed(() => brand.value.company);

const crumbs = useBreadcrumbTrail([{ label: 'Brands', path: '/brands' }, { label: brand.value.name, path: '' }]);
const siteUrl = useSiteConfig().url;
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

usePageSeo({
  title: brand.value.name,
  description: `${brand.value.name}: ${whiskyCountLabel(brand.value.whiskyCount)}${company.value ? `, part of ${company.value.name}` : ''}.`,
  image: brand.value.logo,
});

const brandJsonLd = computed(() => {
  const b = brand.value;
  return {
    '@context': 'https://schema.org',
    '@type': 'Brand',
    'name': b.name,
    'url': `${siteUrl}/brands/${b.slug}`,
    'logo': b.logo,
    'sameAs': b.website ? [b.website] : undefined,
    'foundingDate': b.founded?.toString(),
    'parentOrganization': company.value && { '@type': 'Organization', 'name': company.value.name, 'url': company.value.website },
  };
});

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: () => JSON.stringify(brandJsonLd.value).replace(/</g, '\\u003c'),
  }],
});
</script>

<template>
  <div class="container-page grid gap-8 py-8 lg:grid-cols-[1.4fr_1fr] lg:py-12">
    <div>
      <Breadcrumbs :items="crumbs" />
      <div class="mt-6 flex items-center gap-5">
        <div class="relative aspect-[8/3] w-36 shrink-0 overflow-hidden rounded-card border border-line sm:w-52">
          <BrandLogo
            :name="brand.name"
            :logo="brand.logo"
          />
        </div>
        <div class="min-w-0">
          <p
            v-if="brand.country"
            class="label-mono text-sherry"
          >
            <CountryLink :country="brand.country" />
          </p>
          <h1 class="mt-1 text-4xl font-bold">
            {{ brand.name }}
          </h1>
        </div>
      </div>

      <RichText
        v-if="brand.description"
        :html="brand.description"
        class="mt-6"
      />
      <EmptyNote
        v-else
        class="mt-6"
      >
        No description available yet.
      </EmptyNote>

      <section
        class="mt-10"
        aria-labelledby="whiskies-heading"
      >
        <h2
          id="whiskies-heading"
          class="text-2xl font-bold"
        >
          Whiskies
        </h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <WhiskyCard
            v-for="whisky in data.whiskies"
            :key="whisky.slug"
            :whisky="whisky"
          />
        </div>
      </section>

      <section
        v-if="data.distilleries.length"
        class="mt-10"
        aria-labelledby="distilleries-heading"
      >
        <h2
          id="distilleries-heading"
          class="text-2xl font-bold"
        >
          Distilleries
        </h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <DistilleryCard
            v-for="distillery in data.distilleries"
            :key="distillery.slug"
            :distillery="distillery"
          />
        </div>
      </section>
    </div>

    <aside class="h-fit rounded-card border border-line bg-paper p-5">
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt class="text-smoke">
          Company
        </dt>
        <dd>
          <template v-if="company">
            <CompanyLink
              :company="company"
              class="text-sherry"
            />
          </template>
          <EmptyNote v-else>
            Unknown
          </EmptyNote>
        </dd>
        <dt class="text-smoke">
          Founded
        </dt>
        <dd>
          <span
            v-if="brand.founded"
            class="font-mono"
          >{{ brand.founded }}</span>
          <EmptyNote v-else>
            Unknown
          </EmptyNote>
        </dd>
        <dt class="text-smoke">
          Website
        </dt>
        <dd>
          <a
            v-if="brand.website"
            :href="brand.website"
            class="break-all text-sherry hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >{{ host(brand.website) }}<span class="sr-only"> (opens in a new tab)</span></a>
          <EmptyNote v-else>
            Unknown
          </EmptyNote>
        </dd>
      </dl>
    </aside>
  </div>
</template>
