import { fetchGeoNetAlerts } from '$lib/server/adapters/geonet';
import { fetchMetServiceAlerts } from '$lib/server/adapters/metservice';
import { createSourceCache, type SourceResult } from '$lib/server/cache';
import { tagRegions } from '$lib/server/regions';
import type { Alert, AlertsResponse, SourceStatus } from '$lib/types';

const TTL_MS = 90_000;

function statusOf(result: SourceResult<Alert[]>): SourceStatus {
  if (result.status === 'fresh') return { status: 'fresh', asOf: result.asOf };
  if (result.status === 'stale') {
    return { status: 'stale', asOf: result.asOf, error: result.error };
  }
  return { status: 'unavailable', error: result.error };
}

/** Tagging runs inside the cache loader, so it is only paid for on a refetch. */
const withRegions = (alerts: Alert[]): Alert[] =>
  alerts.map((alert) => ({ ...alert, regions: tagRegions(alert.areas) }));

const alertsOf = (result: SourceResult<Alert[]>) =>
  result.status === 'unavailable' ? [] : result.data;

/** Loads both sources through per-source caches, so one failing never affects the other. */
export function createAlertsService({ now = Date.now }: { now?: () => number } = {}) {
  const metservice = createSourceCache<Alert[]>({ ttlMs: TTL_MS, now });
  const geonet = createSourceCache<Alert[]>({ ttlMs: TTL_MS, now });

  return {
    async load(fetchFn: typeof fetch): Promise<{ status: number; body: AlertsResponse }> {
      const [m, g] = await Promise.all([
        metservice.get(async () => withRegions(await fetchMetServiceAlerts(fetchFn))),
        geonet.get(async () =>
          withRegions(await fetchGeoNetAlerts(fetchFn, { now: new Date(now()) }))
        )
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
