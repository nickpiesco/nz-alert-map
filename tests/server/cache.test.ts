import { describe, expect, it, vi } from 'vitest';
import { createSourceCache } from '$lib/server/cache';

const T0 = Date.parse('2026-12-31T10:00:00Z');

describe('createSourceCache', () => {
  it('serves a repeat request within the TTL without reloading', async () => {
    let now = T0;
    const load = vi.fn(async () => ['a']);
    const cache = createSourceCache<string[]>({ ttlMs: 90_000, now: () => now });

    const first = await cache.get(load);
    now += 60_000;
    const second = await cache.get(load);

    expect(load).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ status: 'fresh', data: ['a'], asOf: '2026-12-31T10:00:00.000Z' });
    expect(second).toEqual(first);
  });

  it('refetches once the TTL has passed', async () => {
    let now = T0;
    const load = vi.fn().mockResolvedValueOnce(['a']).mockResolvedValueOnce(['b']);
    const cache = createSourceCache<string[]>({ ttlMs: 90_000, now: () => now });

    await cache.get(load);
    now += 90_000;
    const second = await cache.get(load);

    expect(load).toHaveBeenCalledTimes(2);
    expect(second).toEqual({ status: 'fresh', data: ['b'], asOf: '2026-12-31T10:01:30.000Z' });
  });

  it('serves the last good data as stale when a refetch fails', async () => {
    let now = T0;
    const load = vi.fn().mockResolvedValueOnce(['a']).mockRejectedValueOnce(new Error('boom'));
    const cache = createSourceCache<string[]>({ ttlMs: 90_000, now: () => now });

    await cache.get(load);
    now += 120_000;
    const second = await cache.get(load);

    expect(second).toEqual({
      status: 'stale',
      data: ['a'],
      asOf: '2026-12-31T10:00:00.000Z',
      error: 'boom'
    });
  });

  it('reports unavailable when it fails with nothing cached', async () => {
    const cache = createSourceCache<string[]>({ ttlMs: 90_000, now: () => T0 });

    const result = await cache.get(async () => {
      throw new Error('boom');
    });

    expect(result).toEqual({ status: 'unavailable', error: 'boom' });
  });
});
