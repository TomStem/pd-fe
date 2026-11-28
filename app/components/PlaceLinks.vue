<script setup lang="ts">
/** "Honshu · Japan" as two separate links (region, country); either may be absent. Sits above a card's stretched-link overlay. */
withDefaults(defineProps<{
  region?: { slug: string; name: string; country: { slug: string } };
  country?: { slug: string; name: string };
  separator?: string;
}>(), { region: undefined, country: undefined, separator: ' · ' });
</script>

<template>
  <span>
    <NuxtLink
      v-if="region"
      :to="`/countries/${region.country.slug}/${region.slug}`"
      class="relative z-10 rounded-sm hover:underline"
    >{{ region.name }}</NuxtLink><template v-if="region && country">{{ separator }}</template><NuxtLink
      v-if="country"
      :to="`/countries/${country.slug}`"
      class="relative z-10 rounded-sm hover:underline"
    >{{ country.name }}</NuxtLink>
  </span>
</template>
