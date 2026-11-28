<script setup lang="ts">
/** Flag and name of a country, linking to its page. `relative z-10` lets it sit above a card's stretched-link overlay. */
defineProps<{ country: { slug: string; name: string; flag?: string } }>();
</script>

<template>
  <NuxtLink
    :to="`/countries/${country.slug}`"
    class="relative z-10 rounded-sm hover:underline"
  >
    <span
      v-if="country.flag"
      aria-hidden="true"
    >{{ country.flag }}</span> {{ country.name }}
  </NuxtLink>
</template>
