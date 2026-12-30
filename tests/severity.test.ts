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
    [1, 'Weak or light intensity'],
    [2, 'Moderate intensity'],
    [3, 'Strong intensity'],
    [4, 'Severe intensity']
  ] as const)(
    'labels quake severity %i by GeoNet intensity, never as a warning: "%s"',
    (severity, label) => {
      expect(severityLabel({ hazard: 'quake', severity })).toBe(label);
    }
  );
});
