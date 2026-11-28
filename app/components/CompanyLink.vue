<script setup lang="ts">
/**
 * Every company mention goes through here: a link to /companies/<slug> when that page exists (`hasPage`, set by the
 * server), else plain text. `relative z-10` lets it sit above a card's stretched-link overlay.
 */
defineProps<{ company: { slug: string; name: string; hasPage?: boolean } }>();
</script>

<template>
  <NuxtLink
    v-if="company.hasPage"
    :to="`/companies/${company.slug}`"
    class="relative z-10 rounded-sm underline decoration-current/30 underline-offset-2 hover:text-sherry hover:decoration-current"
  >{{ company.name }}</NuxtLink>
  <span v-else>{{ company.name }}</span>
</template>
