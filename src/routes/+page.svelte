<script lang="ts">
  import { onMount } from 'svelte';
  import AlertDetail from '$lib/components/AlertDetail.svelte';
  import AlertList from '$lib/components/AlertList.svelte';
  import Map from '$lib/components/Map.svelte';
  import { sortAlerts } from '$lib/alerts';
  import { startPolling } from '$lib/polling';
  import { sourceBanners } from '$lib/sources';
  import type { Alert, AlertsResponse } from '$lib/types';

  const POLL_MS = 60_000;

  let alerts = $state<Alert[]>([]);
  let sources = $state<AlertsResponse['sources']>();
  let selectedId = $state<string | undefined>();

  const sorted = $derived(sortAlerts(alerts));
  const selected = $derived(alerts.find((a) => a.id === selectedId));

  const banners = $derived(sources ? sourceBanners(sources) : []);

  async function refresh() {
    // A 502 still carries a valid body saying which sources are unavailable.
    const res = await fetch('/api/alerts');
    const body: AlertsResponse = await res.json();
    alerts = body.alerts;
    sources = body.sources;
  }

  onMount(() => startPolling(refresh, POLL_MS));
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
    {#each banners as banner (banner.source)}
      <p class="banner {banner.kind}" role="status">{banner.text}</p>
    {/each}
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
  .banner {
    margin: 0;
    padding: 0.5rem 0.75rem;
    font-size: 0.85rem;
    background: #3a3000;
    color: #ffeb18;
    border-bottom: 1px solid #333;
  }
  .banner.unavailable {
    background: #3a1010;
    color: #ff9c9c;
  }
  aside {
    width: 340px;
    overflow-y: auto;
    background: #1a1a1a;
    border-left: 1px solid #333;
  }
</style>
