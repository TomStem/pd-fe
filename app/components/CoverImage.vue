<script setup lang="ts">
const props = withDefaults(defineProps<{
  src?: string;
  alt?: string;
  slugs?: (string | undefined)[];
  /** Pills over the image; give `to` to make one a link (sits above a card's stretched-link overlay). */
  tags?: (string | { label: string; to: string } | undefined)[];
  heightClass?: string;
  imageWidth?: number;
  imageHeight?: number;
  sizes?: string;
  /** Silhouette of the placeholder when there is no image. */
  placeholder?: 'whisky' | 'distillery';
  /** Tailwind object-position class for the image; centred by default. */
  objectClass?: string;
  /** Load right away with high fetch priority; for images above the fold. */
  priority?: boolean;
}>(), { placeholder: undefined, priority: false, objectClass: 'object-center', alt: '', heightClass: 'h-32', src: undefined, slugs: () => [], tags: () => [], imageWidth: 800, imageHeight: 450, sizes: 'sm:100vw md:50vw lg:400px' });

const visibleTags = computed(() => props.tags
  .filter(t => t !== undefined && t !== '')
  .map(t => (typeof t === 'string' ? { label: t } : t) as { label: string; to?: string }));
</script>

<template>
  <div
    class="relative overflow-hidden"
    :class="heightClass"
  >
    <BlurImage
      v-if="src"
      :src="src"
      :alt="alt"
      :width="imageWidth"
      :height="imageHeight"
      :sizes="sizes"
      :object-class="objectClass"
      :priority="priority"
      class="size-full"
    />
    <slot
      v-else
      name="placeholder"
    >
      <PlaceholderImage
        :slugs="slugs"
        :variant="placeholder"
      />
    </slot>
    <div
      v-if="visibleTags.length"
      class="absolute inset-x-3 bottom-2.5 flex flex-wrap gap-1.5"
    >
      <template
        v-for="tag in visibleTags"
        :key="tag.label"
      >
        <NuxtLink
          v-if="tag.to"
          :to="tag.to"
          class="relative z-10 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white transition-colors hover:bg-black/85 hover:underline"
        >{{ tag.label }}</NuxtLink>
        <span
          v-else
          class="rounded-full bg-black/65 px-2.5 py-1 text-xs text-white"
        >{{ tag.label }}</span>
      </template>
    </div>
  </div>
</template>
