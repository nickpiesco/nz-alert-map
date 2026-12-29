import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchMetServiceAlerts } from '$lib/server/adapters/metservice';

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`, 'utf8');

const ATOM_URL = 'https://alerts.metservice.com/cap/atom';
const capUrl = (id: string) => `https://alerts.metservice.com/cap/alert?id=${id}`;

const WIND_ID = '2.49.0.0.554.0.severeweather.nz.20261229203537256.0';
const TS_ID = '2.49.0.0.554.0.tswatch.nz.20261229193735619.0';

/** Minimal Atom index linking to the given CAP ids, shaped like the live feed. */
const atomFor = (ids: string[]) =>
  `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><id>${ATOM_URL}</id>${ids
    .map(
      (id) =>
        `<entry><title>t</title><id>${id}</id><updated>2026-12-30T09:35:37+12:00</updated><link rel="related" type="application/cap+xml" href="${capUrl(id)}" /></entry>`
    )
    .join('')}</feed>`;

/** A fetch backed by a url -> body table. A number is an HTTP error status. */
function fakeFetch(routes: Record<string, string | number>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const body = routes[String(input)];
    if (body === undefined) return new Response('not found', { status: 404 });
    if (typeof body === 'number') return new Response('error', { status: body });
    return new Response(body, { status: 200 });
  }) as typeof fetch;
}

afterEach(() => vi.restoreAllMocks());

describe('fetchMetServiceAlerts', () => {
  it('turns the live Atom index and its CAP alerts into normalized alerts', async () => {
    const alerts = await fetchMetServiceAlerts(
      fakeFetch({
        [ATOM_URL]: fixture('metserviceLiveAtom20261230.xml'),
        [capUrl(WIND_ID)]: fixture('metserviceLiveCapWindWatch20261230.xml'),
        [capUrl(TS_ID)]: fixture('metserviceLiveCapThunderstormWatch20261230.xml')
      })
    );

    expect(alerts).toHaveLength(2);
    const wind = alerts.find((a) => a.id === WIND_ID)!;
    expect(wind).toMatchObject({
      source: 'metservice',
      hazard: 'weather',
      title: 'Strong Wind Watch',
      instruction: 'Action: Monitor for updates.',
      severity: 2,
      onset: '2026-12-31T21:00:00+13:00',
      expires: '2027-01-01T03:00:00+13:00',
      updated: '2026-12-30T09:35:37+13:00',
      sourceUrl: 'https://metservice.com/warnings/home',
      regions: []
    });
    expect(wind.areas[0].geometry.type).toBe('Polygon');
  });

  it.each([
    ['orange warning', 'metserviceSyntheticCapOrange.xml', 3],
    ['red warning', 'metserviceSyntheticCapRed.xml', 4],
    ['yellow watch', 'metserviceLiveCapThunderstormWatch20261230.xml', 2]
  ])('maps the ColourCode of a %s to severity %i', async (_name, file, severity) => {
    const id = /<identifier>([^<]*)/.exec(fixture(file))![1];
    const [alert] = await fetchMetServiceAlerts(
      fakeFetch({ [ATOM_URL]: atomFor([id]), [capUrl(id)]: fixture(file) })
    );
    expect(alert.severity).toBe(severity);
  });

  it('falls back to the headline when there is no ColourCode (2018 sample: bare "Warning")', async () => {
    const id = /<identifier>([^<]*)/.exec(fixture('metserviceCapSample.xml'))![1];
    const [alert] = await fetchMetServiceAlerts(
      fakeFetch({ [ATOM_URL]: atomFor([id]), [capUrl(id)]: fixture('metserviceCapSample.xml') })
    );
    expect(alert.severity).toBe(3);
  });

  it('skips and logs a CAP alert that fails to fetch or parse, keeping the rest', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const alerts = await fetchMetServiceAlerts(
      fakeFetch({
        [ATOM_URL]: atomFor([WIND_ID, TS_ID, 'bad-xml', 'http-500']),
        [capUrl(WIND_ID)]: fixture('metserviceLiveCapWindWatch20261230.xml'),
        [capUrl(TS_ID)]: fixture('metserviceLiveCapThunderstormWatch20261230.xml'),
        [capUrl('bad-xml')]: '<alert><info>',
        [capUrl('http-500')]: 500
      })
    );

    expect(alerts.map((a) => a.id).sort()).toEqual([TS_ID, WIND_ID].sort());
    expect(error).toHaveBeenCalledTimes(2);
  });

  it('throws when the Atom index itself cannot be fetched, so callers can fall back to stale data', async () => {
    await expect(fetchMetServiceAlerts(fakeFetch({ [ATOM_URL]: 503 }))).rejects.toThrow(/503/);
  });
});
