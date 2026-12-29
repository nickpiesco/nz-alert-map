import { json } from '@sveltejs/kit';
import { fetchMetServiceAlerts } from '$lib/server/adapters/metservice';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch }) => {
  try {
    return json({ alerts: await fetchMetServiceAlerts(fetch) });
  } catch (err) {
    console.error('MetService fetch failed:', err);
    return json({ error: 'MetService data is unavailable' }, { status: 502 });
  }
};
