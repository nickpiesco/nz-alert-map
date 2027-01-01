import area from '@turf/area';
import intersect from '@turf/intersect';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import regionsJson from '$lib/server/data/regions.geojson?raw';
import type { AlertArea } from '$lib/types';

const regions = JSON.parse(regionsJson) as FeatureCollection<Polygon, { name: string }>;

export const REGION_NAMES: string[] = regions.features.map((f) => f.properties.name);

/**
 * A region must cover at least this share of an alert area to count. Alert areas and the
 * Stats NZ boundaries come from different datasets, so where an area follows a regional
 * border it overlaps the neighbour by a sliver (0.04% to 0.5% in live MetService data).
 */
const MIN_SHARE = 0.01;

const feature = (area: AlertArea): Feature<Polygon> => ({
  type: 'Feature',
  properties: {},
  geometry: area.geometry
});

/** Names of the regional councils that each cover a meaningful share of any of the alert's areas. */
export function tagRegions(areas: AlertArea[]): string[] {
  return regions.features
    .filter((region) =>
      areas.some((alertArea) => {
        const shape = feature(alertArea);
        const overlap = intersect({ type: 'FeatureCollection', features: [shape, region] });
        return overlap !== null && area(overlap) >= MIN_SHARE * area(shape);
      })
    )
    .map((region) => region.properties.name);
}
