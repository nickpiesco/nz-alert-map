import type { Feature, FeatureCollection, Polygon } from 'geojson';
import regionsJson from '$lib/server/data/regions.geojson?raw';

type Region = Feature<Polygon, { name: string }>;

const regions = JSON.parse(regionsJson) as FeatureCollection<Polygon, { name: string }>;

export const REGION_NAMES: string[] = regions.features.map((f: Region) => f.properties.name);
