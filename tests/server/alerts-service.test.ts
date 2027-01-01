import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAlertsService } from '$lib/server/alerts-service';

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`, 'utf8');

const routes: Record<string, string> = {
  'https://alerts.metservice.com/cap/atom': fixture('metserviceLiveAtom20261230.xml'),
  'https://alerts.metservice.com/cap/alert?id=2.49.0.0.554.0.severeweather.nz.20261229203537256.0':
    fixture('metserviceLiveCapWindWatch20261230.xml'),
  'https://alerts.metservice.com/cap/alert?id=2.49.0.0.554.0.tswatch.nz.20261229193735619.0':
    fixture('metserviceLiveCapThunderstormWatch20261230.xml')
};

// GeoNet's real sample quake is from 2026-05-30, so these tests pin the clock near it.
const geonetRoutes: Record<string, string> = {
  'https://api.geonet.org.nz/cap/1.2/GPA1.0/feed/atom1.0/quake': fixture('geonetSample.xml'),
  'https://api.geonet.org.nz/cap/1.2/GPA1.0/quake/2026p402583.1780095861557977':
    fixture('geonetCapSample.xml')
};

const respondFrom = (table: Record<string, string>): typeof fetch =>
  (async (url: RequestInfo | URL) =>
    new Response(table[String(url)] ?? '', {
      status: table[String(url)] ? 200 : 404
    })) as typeof fetch;

const ASOF = '2026-05-30T12:00:00.000Z';

describe('alerts service', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const service = (now = () => Date.parse(ASOF)) => createAlertsService({ now });

  it('returns MetService warnings and GeoNet quakes together, with per-source status', async () => {
    const { status, body } = await service().load(respondFrom({ ...routes, ...geonetRoutes }));

    expect(status).toBe(200);
    expect(body.alerts.map((a) => a.source).sort()).toEqual(['geonet', 'metservice', 'metservice']);
    expect(body.sources).toEqual({
      metservice: { status: 'fresh', asOf: ASOF },
      geonet: { status: 'fresh', asOf: ASOF }
    });
  });

  it('tags each alert with the regions named in its area', async () => {
    const { body } = await service().load(respondFrom({ ...routes, ...geonetRoutes }));
    const regionsOf = (title: string) => body.alerts.find((a) => a.title.includes(title))?.regions;

    // Areas as worded by the sources: "Wellington and Wairarapa including the Tararua District",
    // "Gisborne, Hawkes Bay", and a quake "15 km east of Seddon, 30 km south-east of Blenheim".
    expect(regionsOf('Wind')).toEqual(expect.arrayContaining(['Wellington', 'Manawatū-Whanganui']));
    expect(regionsOf('Thunderstorm')).toEqual(expect.arrayContaining(['Gisborne', "Hawke's Bay"]));
    expect(body.alerts.find((a) => a.hazard === 'quake')?.regions).toContain('Marlborough');
  });

  it('still returns one source when the other fails, marking it unavailable', async () => {
    const { status, body } = await service().load(respondFrom(routes)); // GeoNet routes 404

    expect(status).toBe(200);
    expect(body.alerts).toHaveLength(2);
    expect(body.sources.metservice).toEqual({ status: 'fresh', asOf: ASOF });
    expect(body.sources.geonet).toMatchObject({ status: 'unavailable' });
  });

  it('responds 502 when every source is unavailable', async () => {
    const { status, body } = await service().load(respondFrom({}));

    expect(status).toBe(502);
    expect(body.sources).toMatchObject({
      metservice: { status: 'unavailable' },
      geonet: { status: 'unavailable' }
    });
  });

  it('does not refetch upstream within the TTL', async () => {
    const fetchFn = vi.fn(respondFrom({ ...routes, ...geonetRoutes }));
    const svc = service();

    await svc.load(fetchFn);
    const callsAfterFirst = fetchFn.mock.calls.length;
    await svc.load(fetchFn);

    expect(fetchFn.mock.calls.length).toBe(callsAfterFirst);
  });

  it('serves last good alerts as stale when an upstream later fails, per source', async () => {
    let now = Date.parse(ASOF);
    const svc = createAlertsService({ now: () => now });
    await svc.load(respondFrom({ ...routes, ...geonetRoutes }));

    now += 5 * 60_000; // past the TTL; GeoNet now fails, MetService still works
    const { status, body } = await svc.load(respondFrom(routes));

    expect(status).toBe(200);
    expect(body.alerts).toHaveLength(3); // GeoNet's quake is kept
    expect(body.sources.metservice).toEqual({
      status: 'fresh',
      asOf: new Date(now).toISOString()
    });
    expect(body.sources.geonet).toMatchObject({ status: 'stale', asOf: ASOF });
  });

  it('responds 200 when every source is stale, since there is still data', async () => {
    let now = Date.parse(ASOF);
    const svc = createAlertsService({ now: () => now });
    await svc.load(respondFrom({ ...routes, ...geonetRoutes }));

    now += 5 * 60_000;
    const { status, body } = await svc.load(respondFrom({}));

    expect(status).toBe(200);
    expect(body.alerts).toHaveLength(3);
    expect(body.sources).toMatchObject({
      metservice: { status: 'stale' },
      geonet: { status: 'stale' }
    });
  });
});
