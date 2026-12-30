import { fetchGeoNetAlerts } from '$lib/server/adapters/geonet';
import { fetchMetServiceAlerts } from '$lib/server/adapters/metservice';
import { createSourceCache, type SourceResult } from '$lib/server/cache';
import type { Alert } from '$lib/types';

export type SourceStatus =
  | { status: 'fresh'; asOf: string }
  | { status: 'stale'; asOf: string; error: string }
  | { status: 'unavailable'; error: string };

export type AlertsResponse = {
  alerts: Alert[];
  sources: { metservice: SourceStatus; geonet: SourceStatus };
};

const TTL_MS = 90_000;

function statusOf(result: SourceResult<Alert[]>): SourceStatus {
  if (result.status === 'fresh') return { status: 'fresh', asOf: result.asOf };
  if (result.status === 'stale') {
    return { status: 'stale', asOf: result.asOf, error: result.error };
  }
  return { status: 'unavailable', error: result.error };
}

const alertsOf = (result: SourceResult<Alert[]>) =>
  result.status === 'unavailable' ? [] : result.data;

/** Loads both sources through per-source caches, so one failing never affects the other. */
export function createAlertsService({ now = Date.now }: { now?: () => number } = {}) {
  const metservice = createSourceCache<Alert[]>({ ttlMs: TTL_MS, now });
  const geonet = createSourceCache<Alert[]>({ ttlMs: TTL_MS, now });

  return {
    async load(fetchFn: typeof fetch): Promise<{ status: number; body: AlertsResponse }> {
      const [m, g] = await Promise.all([
        metservice.get(() => fetchMetServiceAlerts(fetchFn)),
        geonet.get(() => fetchGeoNetAlerts(fetchFn, { now: new Date(now()) }))
      ]);
      for (const [name, r] of [
        ['MetService', m],
        ['GeoNet', g]
      ] as const) {
        if (r.status !== 'fresh') console.error(`${name} fetch failed: ${r.error}`);
      }

      return {
        status: m.status === 'unavailable' && g.status === 'unavailable' ? 502 : 200,
        body: {
          alerts: [...alertsOf(m), ...alertsOf(g)],
          sources: { metservice: statusOf(m), geonet: statusOf(g) }
        }
      };
    }
  };
}
