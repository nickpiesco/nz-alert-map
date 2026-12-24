<script lang="ts">
  import 'svelte-maplibre-gl/vite'; // Required only for GL JS v6+
  import { MapLibre } from 'svelte-maplibre-gl';
  import * as maplibregl from 'maplibre-gl';

  let map = $state.raw<maplibregl.Map | undefined>(undefined);
  let { center, zoom } = $props();

  $inspect(map);
</script>

<MapLibre
  bind:map
  {center}
  inlineStyle="height: 100vh"
  style="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
  {zoom}
/>
