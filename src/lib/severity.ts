import type { Severity } from '$lib/types';

/** MetService-style colours: yellow watch, orange warning, red / darker red severe. */
export const SEVERITY_COLOR: Record<Severity, string> = {
  1: '#9ecae1',
  2: '#ffeb18',
  3: '#ff8000',
  4: '#d7191c'
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  1: 'Advisory',
  2: 'Watch',
  3: 'Warning',
  4: 'Severe Warning'
};
