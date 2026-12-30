import type { Polygon } from 'geojson';

export type Hazard = 'weather' | 'quake'; // later: 'volcano' | 'tsunami'

/** 1 Advisory, 2 Watch, 3 Warning, 4 Severe Warning. */
export type Severity = 1 | 2 | 3 | 4;

export type Source = 'metservice' | 'geonet';

export interface AlertArea {
  description: string;
  geometry: Polygon;
}

export interface Alert {
  id: string;
  source: Source;
  hazard: Hazard;
  title: string;
  description: string;
  instruction?: string;
  severity: Severity;
  onset?: string; // ISO 8601
  expires?: string;
  updated: string;
  sourceUrl?: string;
  areas: AlertArea[];
  /** Regional councils intersected, computed server-side (ticket: regions). */
  regions: string[];
  quake?: {
    magnitude: number;
    depthKm: number;
    /** Where the quake happened; the map marker is drawn here. `areas` holds GeoNet's CAP circle (centre = epicentre; radius meaning undocumented) as a polygon. */
    epicentre: { lat: number; lng: number };
  };
}

export type SourceStatus =
  | { status: 'fresh'; asOf: string }
  | { status: 'stale'; asOf: string; error: string }
  | { status: 'unavailable'; error: string };

export type AlertsResponse = {
  alerts: Alert[];
  sources: { metservice: SourceStatus; geonet: SourceStatus };
};
