import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startPolling } from '$lib/polling';

describe('startPolling', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('loads immediately, then again every interval', async () => {
    const load = vi.fn(async () => {});
    startPolling(load, 60_000);

    expect(load).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(load).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(load).toHaveBeenCalledTimes(4);
  });

  it('stops polling when stopped', async () => {
    const load = vi.fn(async () => {});
    const stop = startPolling(load, 60_000);

    stop();
    await vi.advanceTimersByTimeAsync(180_000);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('skips a tick while the previous load is still running', async () => {
    let finish!: () => void;
    const load = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    startPolling(load, 60_000);

    await vi.advanceTimersByTimeAsync(120_000); // two ticks, first load still pending
    expect(load).toHaveBeenCalledTimes(1);

    finish();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps polling after a load rejects', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    startPolling(load, 60_000);

    await vi.advanceTimersByTimeAsync(60_000);

    expect(load).toHaveBeenCalledTimes(2);
  });
});
