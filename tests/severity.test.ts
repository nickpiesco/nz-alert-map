import { describe, expect, it } from 'vitest';
import { severityLabel } from '$lib/severity';

describe('severityLabel', () => {
  it.each([
    [1, 'Advisory'],
    [2, 'Watch'],
    [3, 'Warning'],
    [4, 'Severe Warning']
  ] as const)('labels weather severity %i as "%s"', (severity, label) => {
    expect(severityLabel({ hazard: 'weather', severity })).toBe(label);
  });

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
