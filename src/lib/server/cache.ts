export type SourceResult<T> =
  | { status: 'fresh'; data: T; asOf: string }
  | { status: 'stale'; data: T; asOf: string; error: string }
  | { status: 'unavailable'; error: string };

type Options = { ttlMs: number; now?: () => number };

/** Caches one source's result for a TTL and remembers the last good value. */
export function createSourceCache<T>({ ttlMs, now = Date.now }: Options) {
  let last: { data: T; fetchedAt: number } | undefined;

  return {
    async get(load: () => Promise<T>): Promise<SourceResult<T>> {
      if (last && now() - last.fetchedAt < ttlMs) {
        return { status: 'fresh', data: last.data, asOf: new Date(last.fetchedAt).toISOString() };
      }
      const fetchedAt = now();
      try {
        const data = await load();
        last = { data, fetchedAt };
        return { status: 'fresh', data, asOf: new Date(fetchedAt).toISOString() };
      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        if (!last) return { status: 'unavailable', error };
        return {
          status: 'stale',
          data: last.data,
          asOf: new Date(last.fetchedAt).toISOString(),
          error
        };
      }
    }
  };
}
