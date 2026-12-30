import { json } from '@sveltejs/kit';
import { createAlertsService } from '$lib/server/alerts-service';
import type { RequestHandler } from './$types';

// One instance for the life of the process: the caches live in its memory.
const service = createAlertsService();

export const GET: RequestHandler = async ({ fetch }) => {
  const { status, body } = await service.load(fetch);
  return json(body, { status });
};
