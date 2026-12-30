import { describe, expect, it } from 'vitest';
import { sourceBanners } from '$lib/sources';

const fresh = { status: 'fresh', asOf: '2026-12-31T08:00:00.000Z' } as const;

describe('sourceBanners', () => {
  it('shows nothing when every source is fresh', () => {
    expect(sourceBanners({ metservice: fresh, geonet: fresh })).toEqual([]);
  });

  it('says when a stale source was last updated, in NZ time', () => {
    const banners = sourceBanners({
      metservice: { status: 'stale', asOf: '2026-12-31T08:00:00.000Z', error: 'boom' },
      geonet: fresh
    });

    expect(banners).toEqual([
      {
        source: 'metservice',
        kind: 'stale',
        text: 'MetService data last updated at Thu 31 Dec, 9:00 pm NZDT'
      }
    ]);
  });

  it('says plainly when a source is unavailable', () => {
    const banners = sourceBanners({
      metservice: fresh,
      geonet: { status: 'unavailable', error: 'boom' }
    });

    expect(banners).toEqual([
      { source: 'geonet', kind: 'unavailable', text: 'GeoNet data is unavailable' }
    ]);
  });

  it('reports each affected source separately', () => {
    const banners = sourceBanners({
      metservice: { status: 'unavailable', error: 'x' },
      geonet: { status: 'stale', asOf: '2026-12-31T08:00:00.000Z', error: 'y' }
    });

    expect(banners.map((b) => b.source)).toEqual(['metservice', 'geonet']);
  });
});
