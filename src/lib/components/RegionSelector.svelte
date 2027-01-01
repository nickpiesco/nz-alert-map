<script lang="ts">
  import { REGIONS } from '$lib/regions';

  let { region = $bindable() }: { region: string } = $props();
</script>

<label>
  <span class="visually-hidden">Region</span>
  <select bind:value={region}>
    <option value="all">All regions</option>
    {#each REGIONS as r (r.name)}
      <option value={r.name}>{r.name}</option>
    {/each}
  </select>
</label>

<style>
  label {
    display: grid;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  select {
    font: inherit;
    background: #222;
    color: inherit;
    border: 1px solid #444;
    padding: 0.25rem;
  }
</style>
