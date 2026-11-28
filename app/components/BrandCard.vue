<script setup lang="ts">
withDefaults(defineProps<{ brand: BrandView; showCompany?: boolean }>(), { showCompany: true });
</script>

<template>
  <article class="card flex h-full flex-col">
    <div class="relative aspect-[8/3] border-b border-line">
      <BrandLogo
        :name="brand.name"
        :logo="brand.logo"
      />
    </div>
    <div class="flex flex-1 flex-col p-4">
      <p
        v-if="brand.country"
        class="label-mono text-sherry"
      >
        <CountryLink :country="brand.country" />
      </p>
      <h3 class="mt-1 text-lg font-bold">
        <NuxtLink
          :to="`/brands/${brand.slug}`"
          class="stretched-link"
        >
          {{ brand.name }}
        </NuxtLink>
      </h3>
      <p
        v-if="showCompany && brand.company"
        class="mt-1 text-sm text-smoke"
      >
        Company: <CompanyLink :company="brand.company" />
      </p>
      <p class="mt-auto pt-3 text-sm text-smoke">
        {{ whiskyCountLabel(brand.whiskyCount) }}
      </p>
    </div>
  </article>
</template>
