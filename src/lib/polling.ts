/**
 * Runs `load` now and then every `intervalMs`. A tick is skipped while the
 * previous load is still running, and a rejected load does not stop polling.
 * Returns a function that stops it.
 */
export function startPolling(load: () => Promise<void>, intervalMs: number): () => void {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await load();
    } catch {
      // The caller handles its own errors; polling carries on.
    } finally {
      running = false;
    }
  };

  void tick();
  const timer = setInterval(tick, intervalMs);
  return () => clearInterval(timer);
}
