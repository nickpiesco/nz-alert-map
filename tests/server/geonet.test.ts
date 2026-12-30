import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchGeoNetAlerts } from '$lib/server/adapters/geonet';

const fixture = (name: string) => readFileSync(`tests/fixtures/${name}`, 'utf8');

const ATOM_URL = 'https://api.geonet.org.nz/cap/1.2/GPA1.0/feed/atom1.0/quake';
const capUrl = (messageId: string) => `https://api.geonet.org.nz/cap/1.2/GPA1.0/quake/${messageId}`;

// Real quake from geonetSample.xml: two CAP messages, the later one is the update.
const LATEST = '2026p402583.1780095861557977';
const OLDER = '2026p402583.1780095540571428';

/** Atom index shaped like the real feed, one entry per [messageId, updatedIso]. */
const atomFor = (entries: [string, string][]) =>
  `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><id>${ATOM_URL}</id>${entries
    .map(
      ([id, updated]) =>
        `<entry><id>https://geonet.org/nz/quakes/${id}</id><updated>${updated}</updated><link rel="alternate" type="text/html" href="https://geonet.org.nz/quakes/${id.split('.')[0]}" /><link rel="alternate" type="application/cap+xml" href="${capUrl(id)}" /></entry>`
    )
    .join('')}</feed>`;

function fakeFetch(routes: Record<string, string | number>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const body = routes[String(input)];
    if (body === undefined) return new Response('not found', { status: 404 });
    if (typeof body === 'number') return new Response('error', { status: body });
    return new Response(body, { status: 200 });
  }) as typeof fetch;
}

// The sample quake happened 2026-05-30T10:56:31+12:00 (= 2026-05-29T22:56:31Z).
const SOON_AFTER = new Date('2026-05-30T12:00:00Z');

afterEach(() => vi.restoreAllMocks());

describe('fetchGeoNetAlerts', () => {
  it('turns the real quake into a normalized alert with epicentre, magnitude and CAP-circle polygon', async () => {
    const alerts = await fetchGeoNetAlerts(
      fakeFetch({
        [ATOM_URL]: fixture('geonetSample.xml'),
        [capUrl(LATEST)]: fixture('geonetCapSample.xml'),
        [capUrl(OLDER)]: fixture('geonetSyntheticCapOlderMessage.xml')
      }),
      { now: SOON_AFTER }
    );

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      id: '2026p402583',
      source: 'geonet',
      hazard: 'quake',
      severity: 3, // intensity "strong"
      onset: '2026-05-30T10:56:31+12:00',
      sourceUrl: 'https://geonet.org.nz/quakes/2026p402583',
      regions: [],
      quake: { magnitude: 4.7, depthKm: 12, epicentre: { lat: -41.67, lng: 174.25 } }
    });
    // GeoNet's headline is "Quake 15 km east of Seddon , intensity strong, approx. M4.7, depth 12 km ...";
    // intensity is shown separately (as severity), so it is dropped from the title.
    expect(alerts[0].title).toBe(
      'Quake 15 km east of Seddon, approx. M4.7, depth 12 km Sat May 30 2026 10:56 AM (NZST).'
    );
    expect(alerts[0].areas[0].geometry.type).toBe('Polygon');
  });

  it('collapses several CAP messages for one quake to the latest', async () => {
    const alerts = await fetchGeoNetAlerts(
      fakeFetch({
        [ATOM_URL]: fixture('geonetSample.xml'),
        [capUrl(LATEST)]: fixture('geonetCapSample.xml'),
        [capUrl(OLDER)]: fixture('geonetSyntheticCapOlderMessage.xml')
      }),
      { now: SOON_AFTER }
    );

    expect(alerts).toHaveLength(1);
    expect(alerts[0].quake?.magnitude).toBe(4.7); // the older message says 4.5
  });

  it('returns only quakes from the last 48 hours', async () => {
    const routes = {
      [ATOM_URL]: fixture('geonetSample.xml'),
      [capUrl(LATEST)]: fixture('geonetCapSample.xml'),
      [capUrl(OLDER)]: fixture('geonetSyntheticCapOlderMessage.xml')
    };

    const justInside = new Date('2026-05-31T22:00:00Z'); // 47h after the quake
    const justOutside = new Date('2026-06-01T00:00:00Z'); // 49h after the quake

    expect(await fetchGeoNetAlerts(fakeFetch(routes), { now: justInside })).toHaveLength(1);
    expect(await fetchGeoNetAlerts(fakeFetch(routes), { now: justOutside })).toHaveLength(0);
  });

  it('defaults to M4+ and lets the caller lower the cutoff', async () => {
    const small = '2026p999001.1780095861557001';
    const routes = {
      [ATOM_URL]: atomFor([
        [LATEST, '2026-05-29T23:04:21Z'],
        [small, '2026-05-29T23:04:21Z']
      ]),
      [capUrl(LATEST)]: fixture('geonetCapSample.xml'),
      [capUrl(small)]: fixture('geonetSyntheticCapM39.xml')
    };

    const byDefault = await fetchGeoNetAlerts(fakeFetch(routes), { now: SOON_AFTER });
    const permissive = await fetchGeoNetAlerts(fakeFetch(routes), {
      now: SOON_AFTER,
      minMagnitude: 3
    });

    expect(byDefault.map((a) => a.id)).toEqual(['2026p402583']);
    expect(permissive.map((a) => a.id).sort()).toEqual(['2026p402583', '2026p999001']);
  });

  it.each([
    ['moderate', 'geonetSyntheticCapModerate.xml', '2026p999002.1780095861557002', 2],
    ['strong', 'geonetCapSample.xml', LATEST, 3],
    ['severe', 'geonetSyntheticCapSevere.xml', '2026p999003.1780095861557003', 4]
  ])('maps intensity "%s" to severity %i', async (_word, file, messageId, severity) => {
    const [alert] = await fetchGeoNetAlerts(
      fakeFetch({
        [ATOM_URL]: atomFor([[messageId, '2026-05-29T23:04:21Z']]),
        [capUrl(messageId)]: fixture(file)
      }),
      { now: SOON_AFTER }
    );
    expect(alert.severity).toBe(severity);
  });

  it('treats an empty feed as "no quakes", not an error (the live feed was empty on 2026-12-30)', async () => {
    const alerts = await fetchGeoNetAlerts(
      fakeFetch({ [ATOM_URL]: fixture('geonetLiveAtomEmpty20261230.xml') }),
      { now: SOON_AFTER }
    );
    expect(alerts).toEqual([]);
  });

  it('skips and logs a quake whose CAP fails, keeping the others', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const alerts = await fetchGeoNetAlerts(
      fakeFetch({
        [ATOM_URL]: atomFor([
          [LATEST, '2026-05-29T23:04:21Z'],
          ['2026p999009.1', '2026-05-29T23:04:21Z']
        ]),
        [capUrl(LATEST)]: fixture('geonetCapSample.xml'),
        [capUrl('2026p999009.1')]: 500
      }),
      { now: SOON_AFTER }
    );

    expect(alerts.map((a) => a.id)).toEqual(['2026p402583']);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('throws when the Atom index cannot be fetched', async () => {
    await expect(fetchGeoNetAlerts(fakeFetch({ [ATOM_URL]: 503 }))).rejects.toThrow(/503/);
  });
});
