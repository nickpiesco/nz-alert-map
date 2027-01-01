import booleanIntersects from '@turf/boolean-intersects';
import type { FeatureCollection, Polygon } from 'geojson';
import regionsJson from '$lib/server/data/regions.geojson?raw';
import type { AlertArea } from '$lib/types';

const regions = JSON.parse(regionsJson) as FeatureCollection<Polygon, { name: string }>;

export const REGION_NAMES: string[] = regions.features.map((f) => f.properties.name);

/** Names of the regional councils that any of the alert's areas intersect. */
export function tagRegions(areas: AlertArea[]): string[] {
  return regions.features
    .filter((region) => areas.some((area) => booleanIntersects(area.geometry, region)))
    .map((region) => region.properties.name);
}
