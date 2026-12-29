import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GET } from '../../src/routes/api/alerts/+server';

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`, 'utf8');

const routes: Record<string, string> = {
  'https://alerts.metservice.com/cap/atom': fixture('metserviceLiveAtom20261230.xml'),
  'https://alerts.metservice.com/cap/alert?id=2.49.0.0.554.0.severeweather.nz.20261229203537256.0':
    fixture('metserviceLiveCapWindWatch20261230.xml'),
  'https://alerts.metservice.com/cap/alert?id=2.49.0.0.554.0.tswatch.nz.20261229193735619.0':
    fixture('metserviceLiveCapThunderstormWatch20261230.xml')
};

const eventWith = (fetchFn: typeof fetch) => ({ fetch: fetchFn }) as Parameters<typeof GET>[0];

describe('GET /api/alerts', () => {
  it('returns normalized MetService alerts as JSON', async () => {
    const fetchFn = (async (url: RequestInfo | URL) =>
      new Response(routes[String(url)] ?? '', {
        status: routes[String(url)] ? 200 : 404
      })) as typeof fetch;

    const res = await GET(eventWith(fetchFn));

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    const body = await res.json();
    expect(body.alerts).toHaveLength(2);
    expect(body.alerts[0]).toMatchObject({ source: 'metservice', hazard: 'weather', severity: 2 });
  });

  it('responds 502 when MetService cannot be reached', async () => {
    const fetchFn = (async () => new Response('down', { status: 503 })) as typeof fetch;

    const res = await GET(eventWith(fetchFn));

    expect(res.status).toBe(502);
  });
});
