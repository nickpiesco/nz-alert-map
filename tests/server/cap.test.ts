import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCap } from '$lib/server/cap';

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`, 'utf8');

describe('parseCap', () => {
  it('parses a CAP polygon into a GeoJSON polygon with [lng, lat] order, closed ring', () => {
    const cap = parseCap(fixture('metserviceLiveCapWindWatch20261230.xml'));

    expect(cap.areas).toHaveLength(1);
    expect(cap.areas[0].description).toBe(
      'Wellington and Wairarapa including the Tararua District'
    );

    const ring = cap.areas[0].geometry.coordinates[0];
    // First CAP point is "-40.982,175.268" (lat,lng); GeoJSON wants [lng, lat].
    expect(ring[0]).toEqual([175.268, -40.982]);
    expect(ring[ring.length - 1]).toEqual(ring[0]);
  });

  it('parses the descriptive fields and MetService parameters from a live watch', () => {
    const cap = parseCap(fixture('metserviceLiveCapWindWatch20261230.xml'));

    expect(cap).toMatchObject({
      identifier: '2.49.0.0.554.0.severeweather.nz.20261229203537256.0',
      sent: '2026-12-30T09:35:37+13:00',
      event: 'wind',
      headline: 'Strong Wind Watch',
      description:
        'Northwest winds may rise to severe gale in exposed places. Chance of upgrading to a Warning: Moderate.',
      instruction: 'Action: Monitor for updates.',
      onset: '2026-12-31T21:00:00+13:00',
      expires: '2027-01-01T03:00:00+13:00',
      web: 'https://metservice.com/warnings/home',
      capSeverity: 'Minor',
      parameters: { ColourCode: 'Yellow', ChanceOfUpgrade: 'Moderate' }
    });
  });

  it('collapses the hard-wrapped text of the 2018 sample into single-spaced prose', () => {
    const cap = parseCap(fixture('metserviceCapSample.xml'));

    expect(cap.description).toMatch(
      /^Periods of northerly rain expected to ease early this afternoon\./
    );
    expect(cap.description).not.toMatch(/\s{2,}|\n/);
    expect(cap.parameters.ColourCode).toBeUndefined();
  });

  it('adds the missing space after commas in area names (live feed says "Gisborne,Hawkes Bay")', () => {
    const cap = parseCap(fixture('metserviceLiveCapThunderstormWatch20261230.xml'));

    expect(cap.areas[0].description).toBe('Gisborne, Hawkes Bay');
  });

  it('keeps every area of a multi-area alert', () => {
    const xml = `<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2"><identifier>x</identifier><sent>2026-01-01T00:00:00+13:00</sent><info><event>rain</event><severity>Minor</severity><headline>h</headline><description>d</description>
      <area><areaDesc>A</areaDesc><polygon>-40,175 -41,175 -41,176 -40,175</polygon></area>
      <area><areaDesc>B</areaDesc><polygon>-42,172 -43,172 -43,173 -42,172</polygon></area>
    </info></alert>`;

    const cap = parseCap(xml);

    expect(cap.areas.map((a) => a.description)).toEqual(['A', 'B']);
    expect(cap.areas[1].geometry.coordinates[0][0]).toEqual([172, -42]);
  });

  it('converts a GeoNet <circle> into a closed polygon whose vertices lie on the circle', () => {
    const cap = parseCap(fixture('geonetCapSample.xml'));

    // <circle>-41.67,174.25 30.4</circle>: centre lat,lng and radius in km.
    expect(cap.areas).toHaveLength(1);
    expect(cap.areas[0].description).toBe('15 km east of Seddon, 30 km south-east of Blenheim');

    const ring = cap.areas[0].geometry.coordinates[0];
    expect(ring.length).toBeGreaterThanOrEqual(33);
    expect(ring[ring.length - 1]).toEqual(ring[0]);
    for (const [lng, lat] of ring) {
      expect(haversineKm(-41.67, 174.25, lat, lng)).toBeCloseTo(30.4, 0);
    }
  });
});

/** Great-circle distance, used as an independent check of the polygon's radius. */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(a));
}
