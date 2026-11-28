<script setup lang="ts">
const route = useRoute();
const data = await useContentFetch<WhiskyDetail>(`/api/whiskies/${route.params.slug}`);
const whisky = computed(() => data.value.whisky);

const crumbs = useBreadcrumbTrail([{ label: 'Whiskies', path: '/whiskies' }, { label: whisky.value.name, path: '' }]);
const placeLinks = computed(() => [
  ...(whisky.value.isBlend ? [] : whisky.value.regions).map(r => ({ key: `region-${r.slug}`, label: r.name, to: `/countries/${r.country.slug}/${r.slug}` })),
  ...whisky.value.countries.map(c => ({ key: `country-${c.slug}`, label: c.name, to: `/countries/${c.slug}` })),
]);
const single = computed(() => (whisky.value.isBlend ? undefined : whisky.value.distilleries[0]));
const hasPlace = (d: DistilleryRef) => Boolean(d.region || d.country);

usePageSeo({
  title: whisky.value.name,
  description: whisky.value.summary ?? `${whisky.value.name} by ${whisky.value.brand?.name ?? whisky.value.distilleries.map(d => d.name).join(', ')}.`,
  image: whisky.value.image,
  seo: whisky.value,
});
</script>

<template>
  <div class="container-page py-8 lg:py-12">
    <Breadcrumbs :items="crumbs" />
    <p class="label-mono mt-6 text-sherry">
      <NuxtLink
        v-if="whisky.brand"
        :to="`/brands/${whisky.brand.slug}`"
        class="hover:underline"
      >
        {{ whisky.brand.name }}
      </NuxtLink>
      <NuxtLink
        v-else-if="single"
        :to="`/distilleries/${single.slug}`"
        class="hover:underline"
      >
        {{ single.name }}
      </NuxtLink>
      <template v-if="placeLinks.length">
        <template v-if="whisky.brand || single">
          ·
        </template>
        <template
          v-for="(place, index) in placeLinks"
          :key="place.key"
        >
          <template v-if="index">
            ,
          </template><NuxtLink
            :to="place.to"
            class="hover:underline"
          >{{ place.label }}</NuxtLink>
        </template>
      </template>
    </p>
    <h1 class="mt-2 text-4xl font-bold">
      {{ whisky.name }}
    </h1>
    <p
      v-if="whisky.brand?.company || whisky.bottler"
      class="mt-2 text-sm text-smoke"
    >
      <template v-if="whisky.brand?.company">
        {{ whisky.brand.name }} is part of <CompanyLink
          :company="whisky.brand.company"
          class="text-sherry"
        />.
      </template>
      <template v-if="whisky.bottler">
        Bottled by {{ whisky.bottler.name }}<template v-if="whisky.bottler.company">
          (<CompanyLink
            :company="whisky.bottler.company"
            class="text-sherry"
          />)
        </template>.
      </template>
    </p>
    <ul class="mt-4 flex flex-wrap gap-2 font-mono text-sm">
      <li
        v-if="whisky.isBlend"
        class="pill"
      >
        Blend
      </li>
      <li
        v-if="whisky.isNas"
        class="pill"
      >
        NAS
      </li>
      <li
        v-else-if="whisky.age"
        class="pill"
      >
        {{ whisky.age }} years
      </li>
      <li
        v-else
        class="pill italic text-smoke"
      >
        Age unknown
      </li>
      <li
        v-if="whisky.abv !== undefined"
        class="pill"
      >
        {{ formatAbv(whisky.abv) }}
      </li>
      <li
        v-else
        class="pill italic text-smoke"
      >
        ABV unknown
      </li>
    </ul>
    <div
      v-if="whisky.casks.length"
      class="mt-3 flex flex-wrap items-center gap-1.5"
    >
      <span class="label-mono mr-1 text-smoke">Cask</span>
      <ul
        class="contents"
        aria-label="Casks"
      >
        <li
          v-for="cask in whisky.casks"
          :key="cask"
          class="dram"
        >
          {{ caskLabel(cask) }}
        </li>
      </ul>
    </div>
    <EmptyNote
      v-else
      class="mt-3 text-sm"
    >
      Casks unknown
    </EmptyNote>
    <div
      v-if="whisky.caskFinish.length"
      class="mt-2 flex flex-wrap items-center gap-1.5"
    >
      <span class="label-mono mr-1 text-smoke">Cask finish</span>
      <ul
        class="contents"
        aria-label="Cask finish"
      >
        <li
          v-for="finish in whisky.caskFinish"
          :key="finish"
          class="dram"
        >
          {{ caskLabel(finish) }}
        </li>
      </ul>
    </div>

    <RichText
      v-if="whisky.description"
      :html="whisky.description"
      class="mt-6"
    />

    <CoverImage
      :src="whisky.image"
      :alt="whisky.name"
      :slugs="[whisky.regions[0]?.slug, whisky.countries[0]?.slug]"
      height-class="aspect-[4/3] md:aspect-[16/9]"
      placeholder="whisky"
      priority
      object-class="object-[50%_10%]"
      :image-width="1200"
      :image-height="675"
      sizes="sm:100vw md:100vw lg:1100px"
      :class="whisky.description ? 'mt-8' : 'mt-6'"
      class="rounded-card"
    />

    <section
      v-if="whisky.isBlend || whisky.brand"
      class="mt-10"
      aria-labelledby="distilleries-heading"
    >
      <h2
        id="distilleries-heading"
        class="text-2xl font-bold"
      >
        {{ whisky.isBlend ? 'Distilleries' : 'Distillery' }}
      </h2>
      <ul
        v-if="whisky.isBlend"
        class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <li
          v-for="distillery in whisky.distilleries"
          :key="distillery.slug"
          class="rounded-card border border-line bg-paper p-4"
        >
          <NuxtLink
            :to="`/distilleries/${distillery.slug}`"
            class="font-bold hover:underline"
          >
            {{ distillery.name }}
          </NuxtLink>
          <p
            v-if="hasPlace(distillery)"
            class="mt-1 text-sm text-smoke"
          >
            <PlaceLinks
              :region="distillery.region"
              :country="distillery.country"
              separator=", "
            />
          </p>
        </li>
      </ul>
      <p
        v-else-if="single"
        class="mt-3"
      >
        <NuxtLink
          :to="`/distilleries/${single.slug}`"
          class="font-bold hover:underline"
        >
          {{ single.name }}
        </NuxtLink>
        <span
          v-if="hasPlace(single)"
          class="text-smoke"
        > · <PlaceLinks
          :region="single.region"
          :country="single.country"
          separator=", "
        /></span>
      </p>
    </section>

    <section
      class="mt-10"
      aria-labelledby="notes-heading"
    >
      <h2
        id="notes-heading"
        class="text-2xl font-bold"
      >
        Tasting notes
      </h2>
      <RichText
        v-if="whisky.notes"
        :html="whisky.notes"
        class="mt-3"
      />
      <EmptyNote
        v-else
        class="mt-3"
      >
        No tasting notes available yet.
      </EmptyNote>
    </section>

    <section
      class="mt-10"
      aria-labelledby="reviews-heading"
    >
      <h2
        id="reviews-heading"
        class="text-2xl font-bold"
      >
        Reviews
      </h2>
      <p
        v-if="whisky.averageRating !== undefined"
        class="mt-2 text-smoke"
      >
        <StarRating :rating="whisky.averageRating" /> average, {{ whisky.reviewCount }} {{ whisky.reviewCount === 1 ? 'review' : 'reviews' }}
      </p>
      <ul
        v-if="data.reviews.length"
        class="mt-4 grid gap-4 md:grid-cols-2"
      >
        <li
          v-for="review in data.reviews"
          :key="review.id"
          class="rounded-card border border-line bg-paper p-5"
        >
          <StarRating :rating="review.rating" />
          <h3 class="mt-1 text-lg font-bold">
            {{ review.title }}
          </h3>
          <RichText
            :html="review.description"
            class="mt-2"
          />
        </li>
      </ul>
      <EmptyNote
        v-else
        class="mt-3"
      >
        No reviews yet.
      </EmptyNote>
    </section>

    <section
      class="mt-12"
      aria-labelledby="tastings-heading"
    >
      <h2
        id="tastings-heading"
        class="text-2xl font-bold"
      >
        Poured at
      </h2>
      <div
        v-if="data.tastings.length"
        class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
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
        Not poured at a tasting yet.
      </EmptyNote>
    </section>

    <section
      v-if="data.siblings.length"
      class="mt-12"
      aria-labelledby="siblings-heading"
    >
      <h2
        id="siblings-heading"
        class="text-2xl font-bold"
      >
        {{ moreFromTitle(whisky, data.siblings) }}
      </h2>
      <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <WhiskyCard
          v-for="sibling in data.siblings"
          :key="sibling.slug"
          :whisky="sibling"
        />
      </div>
    </section>
  </div>
</template>
