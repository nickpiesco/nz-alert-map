import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '$lib/regions';
import type { FeatureCollection, Polygon } from 'geojson';

const boundaries: FeatureCollection<Polygon, { name: string }> = JSON.parse(
  readFileSync('src/lib/server/data/regions.geojson', 'utf8')
);

describe('client region list', () => {
  it('lists the same regions as the bundled boundaries, sorted by name', () => {
    const names = boundaries.features
      .map((f) => f.properties.name)
      .sort((a, b) => a.localeCompare(b));
    expect(REGIONS.map((r) => r.name)).toEqual(names);
  });

  it('gives each region the bounding box of its boundary, as [west, south, east, north]', () => {
    for (const feature of boundaries.features) {
      const points = feature.geometry.coordinates.flat();
      const lngs = points.map(([lng]) => lng);
      const lats = points.map(([, lat]) => lat);
      const region = REGIONS.find((r) => r.name === feature.properties.name);
      expect(region?.bounds).toEqual([
        Math.min(...lngs),
        Math.min(...lats),
        Math.max(...lngs),
        Math.max(...lats)
      ]);
    }
  });
});
