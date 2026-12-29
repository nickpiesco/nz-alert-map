<script lang="ts">
  import 'svelte-maplibre-gl/vite'; // Required only for GL JS v6+
  import { CircleLayer, FillLayer, GeoJSONSource, LineLayer, MapLibre } from 'svelte-maplibre-gl';
  import type { FeatureCollection } from 'geojson';
  import type { Alert } from '$lib/types';
  import { SEVERITY_COLOR } from '$lib/severity';

  let {
    center,
    zoom,
    alerts = []
  }: { center: { lat: number; lng: number }; zoom: number; alerts?: Alert[] } = $props();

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
  {center}
  inlineStyle="height: 100vh"
  style="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
  {zoom}
>
  <GeoJSONSource {data}>
    <FillLayer paint={{ 'fill-color': colorBySeverity, 'fill-opacity': 0.35 }} />
    <LineLayer paint={{ 'line-color': colorBySeverity, 'line-width': 2 }} />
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
    />
  </GeoJSONSource>
</MapLibre>
