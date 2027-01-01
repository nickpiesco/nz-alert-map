/** Regional councils for the selector, with each one's bounding box as [west, south, east, north]. */
export interface RegionOption {
  name: string;
  bounds: [number, number, number, number];
}

/** Derived from the bundled boundaries in src/lib/server/data; tests/regions.test.ts keeps them in step. */
export const REGIONS: RegionOption[] = [
  { name: 'Auckland', bounds: [173.8966, -37.3635, 175.9033, -35.7003] },
  { name: 'Bay of Plenty', bounds: [175.8059, -39.0041, 178.1076, -36.8936] },
  { name: 'Canterbury', bounds: [169.5425, -45.0795, 174.2641, -41.9074] },
  { name: 'Gisborne', bounds: [177.1222, -39.0016, 178.8347, -37.3342] },
  { name: "Hawke's Bay", bounds: [176.0433, -40.4931, 178.2621, -38.5839] },
  { name: 'Manawatū-Whanganui', bounds: [174.6752, -40.8111, 176.8921, -38.4703] },
  { name: 'Marlborough', bounds: [172.7186, -42.4872, 174.6035, -40.4608] },
  { name: 'Nelson', bounds: [173.1764, -41.3931, 173.597, -40.8054] },
  { name: 'Northland', bounds: [172.3934, -36.5585, 174.9929, -34.1935] },
  { name: 'Otago', bounds: [168.1164, -46.8392, 171.4068, -43.9554] },
  { name: 'Southland', bounds: [166.1395, -47.7238, 169.3421, -44.1271] },
  { name: 'Taranaki', bounds: [173.4926, -40.069, 174.9918, -38.7017] },
  { name: 'Tasman', bounds: [172.0307, -42.3056, 173.361, -40.2983] },
  { name: 'Waikato', bounds: [174.3157, -39.3003, 176.5053, -36.2583] },
  { name: 'Wellington', bounds: [174.388, -41.8119, 176.5641, -40.6286] },
  { name: 'West Coast', bounds: [167.8381, -44.4968, 172.6921, -40.6284] }
];
