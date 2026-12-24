<script lang="ts">
  import Map from '$lib/components/Map.svelte';
</script>

<Map center={{ lat: -41, lng: 174 }} zoom={4.5} />

<style>
  :global(body) {
    margin: 0;
  }
</style>
