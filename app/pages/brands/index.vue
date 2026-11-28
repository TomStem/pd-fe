<script setup lang="ts">
const brands = await useContentFetch<BrandView[]>('/api/brands');
useSectionTrail();
usePageSeo({ title: 'Brands', description: 'The brands behind the whiskies we taste, with their country and company.' });

const { choice: sort, setChoice: setSort } = useChoiceParam('sort', brandSorts);
const sorted = computed(() => sortBrands(brands.value, sort.value));
const filters = useFacetFilters(sorted, brandFilterGroups, brandSearchText);
</script>

<template>
  <div>
    <PageHeader
      title="Brands"
      kicker="The names on the label"
      intro="The labels our whiskies are sold under, and the companies behind them."
    />

    <FilterLayout
      :filters="filters"
      search-label="Search brands"
      :count-label="`${filters.visible.length} ${filters.visible.length === 1 ? 'brand' : 'brands'}`"
    >
      <template
        v-if="brands.length > 1"
        #toolbar
      >
        <SortSelect
          class="ml-auto"
          :model-value="sort"
          :options="brandSorts"
          @update:model-value="setSort"
        />
      </template>

      <template #default="{ hasGroups }">
        <!-- Without any brand there is no grid to hydrate: an empty animated grid renders markers the client does not. -->
        <EmptyNote
          v-if="!brands.length"
          class="mt-6"
        >
          No brands added yet.
        </EmptyNote>
        <AnimatedGrid
          v-else
          :narrow="hasGroups"
          :empty="!filters.visible.length"
          :empty-text="brands.length ? 'No brands match these filters.' : 'No brands added yet.'"
          :clearable="filters.activeCount > 0"
          @clear="filters.clear"
        >
          <BrandCard
            v-for="(brand, index) in filters.visible"
            :key="brand.slug"
            :brand="brand"
            :style="{ '--i': Math.min(index, 8) }"
          />
        </AnimatedGrid>
      </template>
    </FilterLayout>
  </div>
</template>
