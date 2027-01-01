import { readFileSync } from 'node:fs';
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

  it('tags every region an area crosses, and nothing for open ocean', () => {
    // Cook Strait, between Wellington and Marlborough.
    expect(tagRegions([box(174.3, -41.3, 0.4)]).sort()).toEqual(['Marlborough', 'Wellington']);
    // The Pacific, well away from any region.
    expect(tagRegions([box(-170, -30)])).toEqual([]);
  });

  it('combines the regions of an alert with several areas, each region once', () => {
    const areas = [box(174.78, -41.29), box(175.3, -41.0), box(172.64, -43.53)];
    expect(tagRegions(areas).sort()).toEqual(['Canterbury', 'Wellington']);
  });

  // Real MetService areas from 2027-01-01. Buller is 99.75% West Coast, with a 0.25% sliver over
  // the Tasman boundary from the two datasets not lining up. The Tararua Range is a real 32% / 68%
  // split between Manawatū-Whanganui and Wellington.
  const liveAreas: AlertArea[] = JSON.parse(
    readFileSync('tests/fixtures/metserviceLiveAreas20270101.json', 'utf8')
  );
  const liveArea = (name: string) => liveAreas.filter((a) => a.description.startsWith(name));

  it('ignores a region that only overlaps the area by a boundary sliver', () => {
    expect(tagRegions(liveArea('Buller'))).toEqual(['West Coast']);
  });

  it('keeps regions that genuinely share the area', () => {
    expect(tagRegions(liveArea('The Tararua Range')).sort()).toEqual([
      'Manawatū-Whanganui',
      'Wellington'
    ]);
  });
});
