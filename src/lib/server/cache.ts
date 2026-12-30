export type SourceResult<T> =
  | { status: 'fresh'; data: T; asOf: string }
  | { status: 'stale'; data: T; asOf: string; error: string }
  | { status: 'unavailable'; error: string };

type Options = {
  /** How long a good result is served without reloading. */
  ttlMs: number;
  /** After a failed load, how long to serve the fallback before retrying. */
  failureBackoffMs?: number;
  now?: () => number;
};

/**
 * Caches one source's result for a TTL and remembers the last good value.
 * Concurrent requests share one load, and a failing source is not retried
 * on every request.
 */
export function createSourceCache<T>({
  ttlMs,
  failureBackoffMs = 15_000,
  now = Date.now
}: Options) {
  let last: { data: T; fetchedAt: number } | undefined;
  let failure: { result: SourceResult<T>; at: number } | undefined;
  let inFlight: Promise<SourceResult<T>> | undefined;

  const freshResult = (good: { data: T; fetchedAt: number }): SourceResult<T> => ({
    status: 'fresh',
    data: good.data,
    asOf: new Date(good.fetchedAt).toISOString()
  });

  async function reload(load: () => Promise<T>): Promise<SourceResult<T>> {
    const startedAt = now();
    try {
      const data = await load();
      last = { data, fetchedAt: startedAt };
      failure = undefined;
      return freshResult(last);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      const result: SourceResult<T> = last
        ? {
            status: 'stale',
            data: last.data,
            asOf: new Date(last.fetchedAt).toISOString(),
            error
          }
        : { status: 'unavailable', error };
      failure = { result, at: now() };
      return result;
    }
  }

  return {
    async get(load: () => Promise<T>): Promise<SourceResult<T>> {
      if (last && now() - last.fetchedAt < ttlMs) return freshResult(last);
      if (failure && now() - failure.at < failureBackoffMs) return failure.result;
      inFlight ??= reload(load).finally(() => {
        inFlight = undefined;
      });
      return inFlight;
    }
  };
}
