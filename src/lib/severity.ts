import type { Alert, Severity } from '$lib/types';

/** MetService-style colours: yellow watch, orange warning, red / darker red severe. */
export const SEVERITY_COLOR: Record<Severity, string> = {
  1: '#9ecae1',
  2: '#ffeb18',
  3: '#ff8000',
  4: '#d7191c'
};

/** Quakes are rated by GeoNet's intensity words, not as watches or warnings. */
const QUAKE_LABEL: Record<Severity, string> = {
  1: 'Weak or light',
  2: 'Moderate',
  3: 'Strong',
  4: 'Severe'
};

/**
 * Quakes need a label because their title no longer says how strong they were. Weather
 * alerts have none: the MetService headline already says "Watch" or "Warning - Orange".
 */
export function severityLabel(alert: Pick<Alert, 'hazard' | 'severity'>): string | undefined {
  return alert.hazard === 'quake' ? QUAKE_LABEL[alert.severity] : undefined;
}
