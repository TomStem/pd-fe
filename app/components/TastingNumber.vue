<script setup lang="ts">
/**
 * The one place that decides how a tasting number looks. Renders inside an eyebrow line
 * (`<p class="label-mono text-sherry">`), so it inherits the mono font and colour of the date next to it:
 * `#19 · 14 NOV · 17:00`. Renders nothing for a tasting without a number.
 * `prefix` gives "Tasting #19"; `separator` is the " · " that follows it (switch off when it is last or alone).
 */
const props = withDefaults(defineProps<{ tasting: Pick<TastingView, 'number'>; prefix?: string; separator?: boolean }>(), {
  prefix: '',
  separator: true,
});

const label = computed(() => tastingNumber(props.tasting));
</script>

<template>
  <template v-if="label">
    <span>{{ prefix }}{{ label }}</span><template v-if="separator">
      {{ ' · ' }}
    </template>
  </template>
</template>
