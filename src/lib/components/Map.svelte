<script lang="ts">
  import 'svelte-maplibre-gl/vite'; // Required only for GL JS v6+
  import { CircleLayer, FillLayer, GeoJSONSource, LineLayer, MapLibre } from 'svelte-maplibre-gl';
  import type { Map as MapLibreMap } from 'maplibre-gl';
  import type { FeatureCollection } from 'geojson';
  import type { Alert } from '$lib/types';
  import { SEVERITY_COLOR } from '$lib/severity';

  let {
    center,
    zoom,
    alerts = [],
    selectedId,
    bounds,
    onselect
  }: {
    center: { lat: number; lng: number };
    zoom: number;
    alerts?: Alert[];
    selectedId?: string;
    /** [west, south, east, north] to fit the view to; when unset the view returns to `center` and `zoom`. */
    bounds?: [number, number, number, number];
    onselect?: (id: string) => void;
  } = $props();

  let map = $state<MapLibreMap>();

  // Skips the first run so the initial view comes from `center` and `zoom`.
  let first = true;
  $effect(() => {
    const target = bounds;
    if (!map) return;
    if (first) {
      first = false;
      if (!target) return;
    }
    if (target) map.fitBounds(target, { padding: 40, duration: 800 });
    else map.flyTo({ center: [center.lng, center.lat], zoom, duration: 800 });
  });

  type ClickEvent = { features?: { properties: Record<string, unknown> }[] };
  const select = (e: ClickEvent) => {
    const id = e.features?.[0]?.properties.id;
    if (typeof id === 'string') onselect?.(id);
  };
  const isSelected = $derived(['==', ['get', 'id'], selectedId ?? ''] as unknown as boolean);
  const pointer = (e: { target: { getCanvas(): HTMLCanvasElement } }, cursor: string) => {
    e.target.getCanvas().style.cursor = cursor;
  };

  // One feature per alert area, carrying the alert's id, title and severity.
  const data = $derived<FeatureCollection>({
    type: 'FeatureCollection',
    features: alerts
      .filter((alert) => alert.hazard === 'weather')
      .flatMap((alert) =>
        alert.areas.map((area) => ({
          type: 'Feature' as const,
          properties: { id: alert.id, title: alert.title, severity: alert.severity },
          geometry: area.geometry
        }))
      )
  });

  // Quakes are drawn at the epicentre; their CAP circle polygon is only for region tagging.
  const quakes = $derived<FeatureCollection>({
    type: 'FeatureCollection',
    features: alerts.flatMap((alert) =>
      alert.quake
        ? [
            {
              type: 'Feature' as const,
              properties: {
                id: alert.id,
                title: alert.title,
                severity: alert.severity,
                magnitude: alert.quake.magnitude
              },
              geometry: {
                type: 'Point' as const,
                coordinates: [alert.quake.epicentre.lng, alert.quake.epicentre.lat]
              }
            }
          ]
        : []
    )
  });

  // Marker radius in px by magnitude.
  const radiusByMagnitude = [
    'interpolate',
    ['linear'],
    ['get', 'magnitude'],
    3,
    4,
    5,
    10,
    7,
    24,
    8,
    36
  ] as unknown as number;

  const colorBySeverity = [
    'match',
    ['get', 'severity'],
    ...([1, 2, 3, 4] as const).flatMap((s) => [s, SEVERITY_COLOR[s]]),
    '#888888'
  ] as unknown as string;
</script>

<MapLibre
  bind:map
  {center}
  inlineStyle="height: 100%"
  style="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
  {zoom}
>
  <GeoJSONSource {data}>
    <FillLayer
      paint={{ 'fill-color': colorBySeverity, 'fill-opacity': 0.35 }}
      onclick={select}
      onmouseenter={(e) => pointer(e, 'pointer')}
      onmouseleave={(e) => pointer(e, '')}
    />
    <LineLayer paint={{ 'line-color': colorBySeverity, 'line-width': 2 }} />
    <LineLayer filter={isSelected} paint={{ 'line-color': '#ffffff', 'line-width': 4 }} />
  </GeoJSONSource>
  <GeoJSONSource data={quakes}>
    <CircleLayer
      paint={{
        'circle-radius': radiusByMagnitude,
        'circle-color': colorBySeverity,
        'circle-opacity': 0.6,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1
      }}
      onclick={select}
      onmouseenter={(e) => pointer(e, 'pointer')}
      onmouseleave={(e) => pointer(e, '')}
    />
    <CircleLayer
      filter={isSelected}
      paint={{
        'circle-radius': ['+', radiusByMagnitude, 5] as unknown as number,
        'circle-color': 'rgba(0,0,0,0)',
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 3
      }}
    />
  </GeoJSONSource>
</MapLibre>
