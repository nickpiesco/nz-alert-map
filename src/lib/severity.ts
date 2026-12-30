import type { Alert, Severity } from '$lib/types';

/** MetService-style colours: yellow watch, orange warning, red / darker red severe. */
export const SEVERITY_COLOR: Record<Severity, string> = {
  1: '#9ecae1',
  2: '#ffeb18',
  3: '#ff8000',
  4: '#d7191c'
};

const WEATHER_LABEL: Record<Severity, string> = {
  1: 'Advisory',
  2: 'Watch',
  3: 'Warning',
  4: 'Severe Warning'
};

/** Quakes are rated by GeoNet's intensity words, not as watches or warnings. */
const QUAKE_LABEL: Record<Severity, string> = {
  1: 'Weak or light',
  2: 'Moderate',
  3: 'Strong',
  4: 'Severe'
};

export function severityLabel(alert: Pick<Alert, 'hazard' | 'severity'>): string {
  return (alert.hazard === 'quake' ? QUAKE_LABEL : WEATHER_LABEL)[alert.severity];
}
