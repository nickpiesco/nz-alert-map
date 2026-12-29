import { json } from '@sveltejs/kit';
import { fetchGeoNetAlerts } from '$lib/server/adapters/geonet';
import { fetchMetServiceAlerts } from '$lib/server/adapters/metservice';
import type { Alert } from '$lib/types';
import type { RequestHandler } from './$types';

type SourceStatus = { ok: true } | { ok: false; error: string };

async function settle(name: string, load: () => Promise<Alert[]>) {
  try {
    return { alerts: await load(), status: { ok: true } as SourceStatus };
  } catch (err) {
    console.error(`${name} fetch failed:`, err);
    return {
      alerts: [] as Alert[],
      status: { ok: false, error: `${name} data is unavailable` } as SourceStatus
    };
  }
}

export const GET: RequestHandler = async ({ fetch }) => {
  const [metservice, geonet] = await Promise.all([
    settle('MetService', () => fetchMetServiceAlerts(fetch)),
    settle('GeoNet', () => fetchGeoNetAlerts(fetch))
  ]);

  const sources = { metservice: metservice.status, geonet: geonet.status };
  const allFailed = !metservice.status.ok && !geonet.status.ok;
  return json(
    { alerts: [...metservice.alerts, ...geonet.alerts], sources },
    { status: allFailed ? 502 : 200 }
  );
};
