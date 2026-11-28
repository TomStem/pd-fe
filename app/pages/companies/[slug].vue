<script setup lang="ts">
// A company page exists when the company has a showable brand or distillery (see getCompany); anything else is a 404.
// There is no /companies index and no menu entry: companies are reached from the distilleries, brands and whiskies that mention them.
const route = useRoute();
const company = await useContentFetch<CompanyView>(`/api/companies/${route.params.slug}`);
const crumbs = useBreadcrumbTrail([{ label: 'Home', path: '/' }, { label: company.value.name, path: '' }]);
const siteUrl = useSiteConfig().url;
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

usePageSeo({
  title: company.value.name,
  description: `${company.value.name}: ${[
    company.value.brandCount && `${company.value.brandCount} ${company.value.brandCount === 1 ? 'brand' : 'brands'}`,
    company.value.distilleryCount && `${company.value.distilleryCount} ${company.value.distilleryCount === 1 ? 'distillery' : 'distilleries'}`,
  ].filter(Boolean).join(' and ')}.`,
  image: company.value.logo,
});

const companyJsonLd = computed(() => {
  const c = company.value;
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    'name': c.name,
    'url': `${siteUrl}/companies/${c.slug}`,
    'logo': c.logo,
    'sameAs': c.website ? [c.website] : undefined,
    'foundingDate': c.founded?.toString(),
  };
});

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: () => JSON.stringify(companyJsonLd.value).replace(/</g, '\\u003c'),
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
            :name="company.name"
            :logo="company.logo"
          />
        </div>
        <div class="min-w-0">
          <p class="label-mono text-sherry">
            Company
          </p>
          <h1 class="mt-1 text-4xl font-bold">
            {{ company.name }}
          </h1>
        </div>
      </div>
      <RichText
        v-if="company.description"
        :html="company.description"
        class="mt-6"
      />
      <EmptyNote
        v-else
        class="mt-6"
      >
        No description available yet.
      </EmptyNote>

      <section
        v-if="company.brands.length"
        class="mt-10"
        aria-labelledby="brands-heading"
      >
        <h2
          id="brands-heading"
          class="text-2xl font-bold"
        >
          Brands
        </h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <BrandCard
            v-for="brand in company.brands"
            :key="brand.slug"
            :brand="brand"
            :show-company="false"
          />
        </div>
      </section>

      <section
        v-if="company.distilleries.length"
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
            v-for="distillery in company.distilleries"
            :key="distillery.slug"
            :distillery="distillery"
            :show-company="false"
          />
        </div>
      </section>
    </div>

    <aside class="h-fit rounded-card border border-line bg-paper p-5">
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt class="text-smoke">
          Founded
        </dt>
        <dd>
          <span
            v-if="company.founded"
            class="font-mono"
          >{{ company.founded }}</span>
          <EmptyNote v-else>
            Unknown
          </EmptyNote>
        </dd>
        <dt class="text-smoke">
          Website
        </dt>
        <dd>
          <a
            v-if="company.website"
            :href="company.website"
            class="break-all text-sherry hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >{{ host(company.website) }}<span class="sr-only"> (opens in a new tab)</span></a>
          <EmptyNote v-else>
            Unknown
          </EmptyNote>
        </dd>
      </dl>
    </aside>
  </div>
</template>
