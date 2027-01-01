<script lang="ts">
  import RegionSelector from '$lib/components/RegionSelector.svelte';
  import { DEFAULT_FILTERS, isDefaultFilters, type FilterState } from '$lib/filters';

  let { filters = $bindable() }: { filters: FilterState } = $props();

  const HAZARD_OPTIONS: { value: FilterState['hazard']; label: string }[] = [
    { value: 'all', label: 'All hazards' },
    { value: 'weather', label: 'Weather' },
    { value: 'quake', label: 'Earthquakes' }
  ];
</script>

<form onsubmit={(e) => e.preventDefault()}>
  <label class="field">
    <span class="visually-hidden">Hazard</span>
    <select bind:value={filters.hazard}>
      {#each HAZARD_OPTIONS as o (o.value)}
        <option value={o.value}>{o.label}</option>
      {/each}
    </select>
  </label>

  <RegionSelector bind:region={filters.region} />

  {#if !isDefaultFilters(filters)}
    <button type="button" onclick={() => (filters = structuredClone(DEFAULT_FILTERS))}>
      Reset filters
    </button>
  {/if}
</form>

<style>
  form {
    padding: 0.75rem 1rem;
    border-bottom: 1px solid #333;
    display: grid;
    gap: 0.5rem;
    font-size: 0.85rem;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .field {
    display: grid;
    gap: 0.2rem;
  }
  select {
    font: inherit;
    background: #222;
    color: inherit;
    border: 1px solid #444;
    padding: 0.25rem;
  }
  button {
    justify-self: start;
    font: inherit;
    background: transparent;
    color: #9ecae1;
    border: 1px solid #444;
    padding: 0.25rem 0.6rem;
    cursor: pointer;
  }
</style>
