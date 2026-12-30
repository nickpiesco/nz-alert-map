import type { Alert } from '$lib/types';

const instant = (iso: string | undefined, fallback: number) => (iso ? Date.parse(iso) : fallback);

/** Highest severity first, then soonest expiry (none last), then most recently updated. */
export function sortAlerts(alerts: Alert[]): Alert[] {
  return [...alerts].sort(
    (a, b) =>
      b.severity - a.severity ||
      instant(a.expires, Infinity) - instant(b.expires, Infinity) ||
      instant(b.updated, 0) - instant(a.updated, 0)
  );
}
