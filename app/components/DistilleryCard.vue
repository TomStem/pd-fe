<script setup lang="ts">
const props = withDefaults(defineProps<{ distillery: DistilleryView; priority?: boolean; showCompany?: boolean }>(), { priority: false, showCompany: true });

const facts = computed(() => [props.distillery.town, props.distillery.founded].filter(Boolean));
</script>

<template>
  <article class="card flex h-full flex-col">
    <CoverImage
      :src="distillery.image"
      :alt="distillery.name"
      :slugs="[distillery.region?.slug, distillery.country.slug]"
      :priority="priority"
      height-class="aspect-[8/3]"
      placeholder="distillery"
      :image-width="1200"
      :image-height="450"
    />
    <div class="flex flex-1 flex-col p-4">
      <p class="label-mono text-sherry">
        <PlaceLinks
          :region="distillery.region"
          :country="distillery.country"
        />
      </p>
      <h3 class="mt-1 text-lg font-bold">
        <NuxtLink
          :to="`/distilleries/${distillery.slug}`"
          class="stretched-link"
        >
          {{ distillery.name }}
        </NuxtLink>
      </h3>
      <p
        v-if="distillery.summary"
        class="mt-1 text-sm text-smoke"
      >
        {{ distillery.summary }}
      </p>
      <p
        v-if="showCompany && distillery.company"
        class="mt-1 truncate text-sm text-smoke"
      >
        <CompanyLink :company="distillery.company" />
      </p>
      <p
        v-if="facts.length"
        class="mt-auto pt-3 text-sm text-smoke"
      >
        {{ facts.join(' · ') }}
      </p>
    </div>
  </article>
</template>
