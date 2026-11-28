<script setup lang="ts">
const route = useRoute();
const data = await useContentFetch<DistilleryDetail>(`/api/distilleries/${route.params.slug}`);
const distillery = computed(() => data.value.distillery);
const country = computed(() => distillery.value.country);
const region = computed(() => distillery.value.region);
const single = computed(() => [distillery.value]);

const crumbs = useBreadcrumbTrail([
  { label: 'Distilleries', path: '/distilleries' },
  { label: distillery.value.name, path: '' },
]);

usePageSeo({
  title: distillery.value.name,
  description: distillery.value.summary,
  seo: distillery.value,
});
</script>

<template>
  <div class="container-page grid gap-8 py-8 lg:grid-cols-[1.4fr_1fr] lg:py-12">
    <div>
      <Breadcrumbs :items="crumbs" />
      <h1 class="mt-6 text-4xl font-bold">
        {{ distillery.name }}
      </h1>
      <p
        v-if="distillery.summary"
        class="mt-3 text-lg text-smoke"
      >
        {{ distillery.summary }}
      </p>
      <RichText
        v-if="distillery.story"
        :html="distillery.story"
        class="mt-6"
      />
      <EmptyNote
        v-else
        class="mt-6"
      >
        No description available yet.
      </EmptyNote>

      <BlurImage
        v-if="distillery.image"
        :src="distillery.image"
        :alt="`Photo of ${distillery.name}`"
        :width="1200"
        :height="450"
        sizes="sm:100vw md:100vw lg:1100px"
        priority
        class="mt-8 aspect-[8/3] w-full rounded-card"
      />

      <section
        v-if="distillery.photos.length"
        class="mt-10"
        aria-labelledby="photos-heading"
      >
        <h2
          id="photos-heading"
          class="text-2xl font-bold"
        >
          Photos
        </h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <BlurImage
            v-for="photo in distillery.photos"
            :key="photo"
            :src="photo"
            :alt="`Photo of ${distillery.name}`"
            :width="800"
            :height="600"
            class="aspect-[4/3] rounded-card"
          />
        </div>
      </section>

      <section
        class="mt-10"
        aria-labelledby="whiskies-heading"
      >
        <h2
          id="whiskies-heading"
          class="text-2xl font-bold"
        >
          Whiskies from {{ distillery.name }}
        </h2>
        <div
          v-if="data.whiskies.length"
          class="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <WhiskyCard
            v-for="whisky in data.whiskies"
            :key="whisky.slug"
            :whisky="whisky"
          />
        </div>
        <EmptyNote
          v-else
          class="mt-3"
        >
          No whiskies from this distillery yet.
        </EmptyNote>
      </section>

      <section
        v-if="distillery.brands.length"
        class="mt-10"
        aria-labelledby="brands-heading"
      >
        <h2
          id="brands-heading"
          class="text-2xl font-bold"
        >
          Brands
        </h2>
        <ul class="mt-4 grid gap-3 sm:grid-cols-2">
          <li
            v-for="brand in distillery.brands"
            :key="brand.slug"
            class="card flex items-center gap-3 p-3"
          >
            <div class="relative aspect-[8/3] w-24 shrink-0 overflow-hidden rounded-lg border border-line">
              <BrandLogo
                :name="brand.name"
                :logo="brand.logo"
              />
            </div>
            <div class="min-w-0">
              <NuxtLink
                :to="`/brands/${brand.slug}`"
                class="stretched-link font-bold"
              >
                {{ brand.name }}
              </NuxtLink>
              <p class="text-sm text-smoke">
                {{ whiskyCountLabel(brand.whiskyCount) }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section
        class="mt-10"
        aria-labelledby="tastings-heading"
      >
        <h2
          id="tastings-heading"
          class="text-2xl font-bold"
        >
          Tastings featuring {{ distillery.name }}
        </h2>
        <div
          v-if="data.tastings.length"
          class="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <TastingCard
            v-for="tasting in data.tastings"
            :key="tasting.slug"
            :tasting="tasting"
          />
        </div>
        <EmptyNote
          v-else
          class="mt-3"
        >
          No tastings featuring this distillery yet.
        </EmptyNote>
      </section>

      <section
        class="mt-10"
        aria-labelledby="trips-heading"
      >
        <h2
          id="trips-heading"
          class="text-2xl font-bold"
        >
          Trips along {{ distillery.name }}
        </h2>
        <div
          v-if="data.trips.length"
          class="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <TripCard
            v-for="trip in data.trips"
            :key="trip.slug"
            :trip="trip"
          />
        </div>
        <EmptyNote
          v-else
          class="mt-3"
        >
          No trips along this distillery yet.
        </EmptyNote>
      </section>
    </div>

    <aside class="h-fit space-y-5">
      <div class="rounded-card border border-line bg-paper p-5">
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt class="text-smoke">
            {{ region ? 'Region' : 'Country' }}
          </dt>
          <dd>
            <PlaceLinks
              :region="region"
              :country="country"
              separator=", "
              class="text-sherry"
            />
          </dd>
          <dt class="text-smoke">
            Town
          </dt>
          <dd>
            <template v-if="distillery.town">
              {{ distillery.town }}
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
              v-if="distillery.founded"
              class="font-mono"
            >{{ distillery.founded }}</span>
            <EmptyNote v-else>
              Unknown
            </EmptyNote>
          </dd>
          <template v-if="distillery.visitable !== undefined">
            <dt class="text-smoke">
              Open to visitors
            </dt>
            <dd>{{ distillery.visitable ? 'Yes' : 'No' }}</dd>
          </template>
          <dt class="text-smoke">
            Company
          </dt>
          <dd>
            <template v-if="distillery.company">
              <CompanyLink
                :company="distillery.company"
                class="text-sherry"
              />
            </template>
            <EmptyNote v-else>
              Unknown
            </EmptyNote>
          </dd>
          <dt class="text-smoke">
            Website
          </dt>
          <dd>
            <a
              v-if="distillery.website"
              :href="distillery.website"
              class="break-all text-sherry hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >{{ distillery.website.replace(/^https?:\/\/(www\.)?/, '') }}<span class="sr-only"> (opens in a new tab)</span></a>
            <EmptyNote v-else>
              Unknown
            </EmptyNote>
          </dd>
        </dl>
      </div>
      <DistilleryMap
        v-if="distillery.location"
        :distilleries="single"
      />
      <EmptyNote v-else>
        No location known yet.
      </EmptyNote>
    </aside>
  </div>
</template>
