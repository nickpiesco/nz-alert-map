import { describe, expect, it } from 'vitest';
import { REGION_NAMES, tagRegions } from '$lib/server/regions';
import type { AlertArea } from '$lib/types';

describe('bundled regional council boundaries', () => {
  it('has the 16 regional councils', () => {
    expect([...REGION_NAMES].sort()).toEqual(
      [
        'Auckland',
        'Bay of Plenty',
        'Canterbury',
        'Gisborne',
        "Hawke's Bay",
        'Manawatū-Whanganui',
        'Marlborough',
        'Nelson',
        'Northland',
        'Otago',
        'Southland',
        'Taranaki',
        'Tasman',
        'Waikato',
        'Wellington',
        'West Coast'
      ].sort()
    );
  });
});

/** A small rectangle around a point, as an alert area. */
const box = (lng: number, lat: number, d = 0.02): AlertArea => ({
  description: 'test area',
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [lng - d, lat - d],
        [lng + d, lat - d],
        [lng + d, lat + d],
        [lng - d, lat + d],
        [lng - d, lat - d]
      ]
    ]
  }
});

describe('tagRegions', () => {
  it('tags an area with the region it sits in', () => {
    expect(tagRegions([box(174.78, -41.29)])).toEqual(['Wellington']); // Wellington city
    expect(tagRegions([box(172.64, -43.53)])).toEqual(['Canterbury']); // Christchurch
  });
});
