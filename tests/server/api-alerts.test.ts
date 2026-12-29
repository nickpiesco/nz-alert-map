import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../../src/routes/api/alerts/+server';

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

const eventWith = (fetchFn: typeof fetch) => ({ fetch: fetchFn }) as Parameters<typeof GET>[0];

describe('GET /api/alerts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-05-30T12:00:00Z'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.useRealTimers());

  it('returns MetService warnings and GeoNet quakes together, with per-source status', async () => {
    const res = await GET(eventWith(respondFrom({ ...routes, ...geonetRoutes })));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    const body = await res.json();
    expect(body.alerts.map((a: { source: string }) => a.source).sort()).toEqual([
      'geonet',
      'metservice',
      'metservice'
    ]);
    expect(body.sources).toEqual({ metservice: { ok: true }, geonet: { ok: true } });
  });

  it('still returns one source when the other fails, flagging the failure', async () => {
    const res = await GET(eventWith(respondFrom(routes))); // GeoNet routes 404

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.alerts).toHaveLength(2);
    expect(body.sources.metservice).toEqual({ ok: true });
    expect(body.sources.geonet).toMatchObject({ ok: false });
  });

  it('responds 502 when every source fails', async () => {
    const res = await GET(eventWith(respondFrom({})));

    expect(res.status).toBe(502);
    expect((await res.json()).sources).toMatchObject({
      metservice: { ok: false },
      geonet: { ok: false }
    });
  });
});
