<script setup lang="ts">
/**
 * Fills its (relatively positioned, fixed-aspect) parent with a calm neutral tile: the logo, contained and never cropped, or for a brand without
 * a logo a monogram on the site's bordeaux/amber gradient. The name is shown next to it, so the tile is decorative.
 */
const props = defineProps<{ name: string; logo?: string }>();
const letter = computed(() => monogram(props.name));
</script>

<template>
  <div class="absolute inset-0 flex items-center justify-center overflow-hidden bg-cream">
    <NuxtImg
      v-if="logo"
      :src="logo"
      alt=""
      :width="480"
      :height="240"
      loading="lazy"
      class="size-full object-contain p-[7%]"
    />
    <div
      v-else
      class="flex size-full items-center justify-center bg-gradient-to-br from-sherry via-[#7a2a1a] to-amber"
      aria-hidden="true"
    >
      <span class="font-display text-5xl font-bold text-malt drop-shadow-sm">{{ letter }}</span>
    </div>
  </div>
</template>
