import type { Alert, Hazard } from '$lib/types';

export interface FilterState {
  hazard: Hazard | 'all';
  /** A regional council name, or 'all'. Alerts in no region only show under 'all'. */
  region: string;
}

export const DEFAULT_FILTERS: FilterState = { hazard: 'all', region: 'all' };

export function filterAlerts(alerts: Alert[], filters: FilterState): Alert[] {
  return alerts.filter(
    (a) =>
      (filters.hazard === 'all' || filters.hazard === a.hazard) &&
      (filters.region === 'all' || a.regions.includes(filters.region))
  );
}

export function isDefaultFilters(filters: FilterState): boolean {
  return filters.hazard === DEFAULT_FILTERS.hazard && filters.region === DEFAULT_FILTERS.region;
}
