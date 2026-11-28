<script setup lang="ts">
const props = defineProps<{ items: { label: string; to?: string }[] }>();

// Long trails collapse to first … last two; a trail that differs from the first render fades in.
const slots = computed(() => collapseTrail(props.items.map(i => ({ label: i.label, path: i.to ?? '' }))).map(s => ({
  ...s,
  to: s.crumb?.path || undefined,
})));
const onlyClass = { desktop: 'max-md:hidden', mobile: 'md:hidden' };
const lastIndex = computed(() => slots.value.length - 1);
</script>

<template>
  <nav
    aria-label="Breadcrumb"
    class="text-sm text-smoke"
  >
    <!-- One line of fixed height: the server's default trail and the visitor's trail never shift the page. -->
    <ol class="flex h-6 flex-nowrap items-center gap-x-2 overflow-y-visible overflow-x-clip leading-6">
      <template
        v-for="(slot, index) in slots"
        :key="`${index}-${slot.crumb?.label ?? 'more'}`"
      >
        <li
          class="flex items-center gap-2"
          :class="[
            slot.only && onlyClass[slot.only],
            slot.crumb ? (index === lastIndex ? 'min-w-[12ch] shrink-[0.3]' : 'min-w-[5ch] shrink') : 'shrink-0',
          ]"
        >
          <NuxtLink
            v-if="slot.crumb && slot.to"
            :to="slot.to"
            class="truncate rounded-sm hover:text-sherry hover:underline"
          >
            {{ slot.crumb.label }}
          </NuxtLink>
          <span
            v-else-if="slot.crumb"
            class="truncate font-medium text-sherry"
            aria-current="page"
          >{{ slot.crumb.label }}</span>
          <span
            v-else
            aria-hidden="true"
          >…</span>
          <span
            v-if="index < lastIndex"
            aria-hidden="true"
            class="shrink-0"
          >›</span>
        </li>
      </template>
    </ol>
  </nav>
</template>
