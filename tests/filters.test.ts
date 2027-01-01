import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, filterAlerts, isDefaultFilters } from '$lib/filters';
import type { Alert, Severity } from '$lib/types';

const weather = (id: string, severity: Severity = 2): Alert => ({
  id,
  source: 'metservice',
  hazard: 'weather',
  title: id,
  description: '',
  severity,
  updated: '2026-12-30T00:00:00Z',
  areas: [],
  regions: []
});

const inRegions = (alert: Alert, ...regions: string[]): Alert => ({ ...alert, regions });

const quake = (id: string, magnitude: number, severity: Severity = 2): Alert => ({
  ...weather(id, severity),
  source: 'geonet',
  hazard: 'quake',
  quake: { magnitude, depthKm: 10, epicentre: { lat: -41, lng: 174 } }
});

const ids = (alerts: Alert[]) => alerts.map((a) => a.id);

describe('filterAlerts', () => {
  it('shows only the chosen hazard', () => {
    const alerts = [weather('rain'), quake('m5', 5)];
    expect(ids(filterAlerts(alerts, { ...DEFAULT_FILTERS, hazard: 'weather' }))).toEqual(['rain']);
    expect(ids(filterAlerts(alerts, { ...DEFAULT_FILTERS, hazard: 'quake' }))).toEqual(['m5']);
    expect(ids(filterAlerts(alerts, { ...DEFAULT_FILTERS, hazard: 'all' }))).toEqual([
      'rain',
      'm5'
    ]);
  });
});

describe('filterAlerts by region', () => {
  const alerts = [
    inRegions(weather('wgtn'), 'Wellington'),
    inRegions(weather('strait'), 'Wellington', 'Marlborough'),
    inRegions(quake('m5', 5), 'Canterbury'),
    weather('offshore')
  ];

  it('keeps alerts that touch the chosen region, including multi-region ones', () => {
    const only = (region: string) => ids(filterAlerts(alerts, { ...DEFAULT_FILTERS, region }));
    expect(only('Wellington')).toEqual(['wgtn', 'strait']);
    expect(only('Marlborough')).toEqual(['strait']);
  });

  it('shows everything, including alerts with no region, for all regions', () => {
    expect(ids(filterAlerts(alerts, DEFAULT_FILTERS))).toEqual([
      'wgtn',
      'strait',
      'm5',
      'offshore'
    ]);
  });

  it('combines with the hazard filter', () => {
    const f = { hazard: 'quake' as const, region: 'Wellington' };
    expect(ids(filterAlerts(alerts, f))).toEqual([]);
  });
});

describe('isDefaultFilters', () => {
  it('is true for a copy of the defaults and false once any filter changes', () => {
    expect(isDefaultFilters(structuredClone(DEFAULT_FILTERS))).toBe(true);
    expect(isDefaultFilters({ ...DEFAULT_FILTERS, hazard: 'quake' })).toBe(false);
    expect(isDefaultFilters({ ...DEFAULT_FILTERS, region: 'Otago' })).toBe(false);
  });
});
