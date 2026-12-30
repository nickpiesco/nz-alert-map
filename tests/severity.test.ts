import { describe, expect, it } from 'vitest';
import { severityLabel } from '$lib/severity';

describe('severityLabel', () => {
  it.each([1, 2, 3, 4] as const)(
    'has no label for weather severity %i, because the headline already says it',
    (severity) => {
      expect(severityLabel({ hazard: 'weather', severity })).toBeUndefined();
    }
  );

  it.each([
    [1, 'Weak or light'],
    [2, 'Moderate'],
    [3, 'Strong'],
    [4, 'Severe']
  ] as const)(
    'labels quake severity %i by the GeoNet intensity word, never as a warning: "%s"',
    (severity, label) => {
      expect(severityLabel({ hazard: 'quake', severity })).toBe(label);
    }
  );
});
