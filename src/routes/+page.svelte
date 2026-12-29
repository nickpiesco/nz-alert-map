<script lang="ts">
  import { onMount } from 'svelte';
  import Map from '$lib/components/Map.svelte';
  import type { Alert } from '$lib/types';

  let alerts = $state<Alert[]>([]);

  onMount(async () => {
    const res = await fetch('/api/alerts');
    if (res.ok) alerts = (await res.json()).alerts;
  });
</script>

<Map center={{ lat: -41, lng: 174 }} zoom={4.5} {alerts} />

<style>
  :global(body) {
    margin: 0;
  }
</style>
