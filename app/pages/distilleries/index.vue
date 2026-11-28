<script setup lang="ts">
const distilleries = await useContentFetch<DistilleryView[]>('/api/distilleries');
useSectionTrail();
usePageSeo({ title: 'Distilleries', description: 'All distilleries on the map and in the list, filterable by country, region and visiting.' });

const { choice: sort, setChoice: setSort } = useChoiceParam('sort', distillerySorts);
const sorted = computed(() => sortDistilleries(distilleries.value, sort.value));
const filters = useFacetFilters(sorted, distilleryFilterGroups, distillerySearchText);
</script>

<template>
  <div>
    <PageHeader
      title="Distilleries"
      kicker="Explore"
      intro="Where the whisky comes from. Filter by country and region, or use the map."
    />

    <FilterLayout
      :filters="filters"
      search-label="Search distilleries"
      :count-label="`${filters.visible.length} ${filters.visible.length === 1 ? 'distillery' : 'distilleries'}`"
    >
      <template
        v-if="distilleries.length > 1"
        #toolbar
      >
        <SortSelect
          class="ml-auto"
          :model-value="sort"
          :options="distillerySorts"
          @update:model-value="setSort"
        />
      </template>

      <template #default="{ hasGroups }">
        <DistilleryMap
          v-if="filters.visible.length"
          :distilleries="filters.visible"
          :class="hasGroups ? 'mt-4' : 'mt-6'"
        />
        <AnimatedGrid
          :narrow="hasGroups"
          :empty="!filters.visible.length"
          :empty-text="distilleries.length ? 'No distilleries match these filters.' : 'No distilleries added yet.'"
          :clearable="filters.activeCount > 0"
          @clear="filters.clear"
        >
          <DistilleryCard
            v-for="(distillery, index) in filters.visible"
            :key="distillery.slug"
            :distillery="distillery"
            :priority="index < 3"
            :style="{ '--i': Math.min(index, 8) }"
          />
        </AnimatedGrid>
      </template>
    </FilterLayout>
  </div>
</template>
