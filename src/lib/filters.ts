import type { Alert, Hazard } from '$lib/types';

export interface FilterState {
  hazard: Hazard | 'all';
}

export const DEFAULT_FILTERS: FilterState = { hazard: 'all' };

export function filterAlerts(alerts: Alert[], filters: FilterState): Alert[] {
  return alerts.filter((a) => filters.hazard === 'all' || filters.hazard === a.hazard);
}

export function isDefaultFilters(filters: FilterState): boolean {
  return filters.hazard === DEFAULT_FILTERS.hazard;
}
