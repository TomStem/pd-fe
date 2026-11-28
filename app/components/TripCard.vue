<script setup lang="ts">
const props = defineProps<{ trip: TripView; priority?: boolean }>();

const primaryRegion = computed(() => props.trip.regions[0]);
const tags = computed(() => [
  primaryRegion.value && { label: primaryRegion.value.name, to: `/countries/${primaryRegion.value.country.slug}/${primaryRegion.value.slug}` },
  `${tripLength(props.trip.startDate, props.trip.endDate)} days`,
]);
</script>

<template>
  <article class="card flex h-full flex-col">
    <CoverImage
      :src="trip.image"
      :alt="trip.title"
      :slugs="[primaryRegion?.slug, primaryRegion?.country.slug]"
      :tags="tags"
      :priority="priority"
      height-class="h-40"
    />
    <div class="flex flex-1 flex-col p-4">
      <p
        v-if="trip.country"
        class="label-mono text-sherry"
      >
        <CountryLink :country="trip.country" />
      </p>
      <h3 class="mt-1 text-lg font-bold">
        <NuxtLink
          :to="`/trips/${trip.slug}`"
          class="stretched-link"
        >
          {{ trip.title }}
        </NuxtLink>
      </h3>
      <p
        v-if="trip.summary"
        class="mt-1 text-sm text-smoke"
      >
        {{ trip.summary }}
      </p>
      <p class="mt-auto pt-3 text-sm text-smoke">
        {{ formatDateRange(trip.startDate, trip.endDate) }}
      </p>
    </div>
  </article>
</template>
