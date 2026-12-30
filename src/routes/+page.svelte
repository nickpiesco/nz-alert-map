<script lang="ts">
  import { onMount } from 'svelte';
  import AlertDetail from '$lib/components/AlertDetail.svelte';
  import AlertList from '$lib/components/AlertList.svelte';
  import Map from '$lib/components/Map.svelte';
  import { sortAlerts } from '$lib/alerts';
  import type { Alert } from '$lib/types';

  let alerts = $state<Alert[]>([]);
  let selectedId = $state<string | undefined>();

  const sorted = $derived(sortAlerts(alerts));
  const selected = $derived(alerts.find((a) => a.id === selectedId));

  onMount(async () => {
    const res = await fetch('/api/alerts');
    if (res.ok) alerts = (await res.json()).alerts;
  });
</script>

<main>
  <div class="map">
    <Map
      center={{ lat: -41, lng: 174 }}
      zoom={4.5}
      {alerts}
      {selectedId}
      onselect={(id) => (selectedId = id)}
    />
  </div>
  <aside>
    {#if selected}
      <AlertDetail alert={selected} onback={() => (selectedId = undefined)} />
    {:else}
      <AlertList alerts={sorted} {selectedId} onselect={(id) => (selectedId = id)} />
    {/if}
  </aside>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #111;
    color: #eee;
    font-family: system-ui, sans-serif;
  }
  main {
    display: flex;
    height: 100vh;
  }
  .map {
    flex: 1;
    min-width: 0;
  }
  aside {
    width: 340px;
    overflow-y: auto;
    background: #1a1a1a;
    border-left: 1px solid #333;
  }
</style>
