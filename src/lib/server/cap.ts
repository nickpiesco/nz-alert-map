import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { Polygon } from 'geojson';

export interface CapArea {
  description: string;
  geometry: Polygon;
}

export interface ParsedCap {
  identifier: string;
  sent: string;
  event: string;
  headline: string;
  description: string;
  instruction?: string;
  onset?: string;
  expires?: string;
  web?: string;
  /** Raw CAP `<severity>`: Extreme | Severe | Moderate | Minor | Unknown. */
  capSeverity: string;
  /** CAP `<parameter>` name/value pairs, e.g. MetService `ColourCode`. */
  parameters: Record<string, string>;
  areas: CapArea[];
}

const parser = new XMLParser({
  removeNSPrefix: true,
  parseTagValue: false,
  isArray: (name) => name === 'area' || name === 'parameter'
});

/** Collapse hard-wrapped CAP text into single-spaced prose. */
const clean = (value: unknown): string | undefined =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() || undefined : undefined;

/** CAP polygon text is whitespace-separated "lat,lng" pairs; GeoJSON wants [lng, lat]. */
function polygonToGeoJson(text: string): Polygon {
  const ring = text
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [lat, lng] = pair.split(',').map(Number);
      return [lng, lat];
    });
  return { type: 'Polygon', coordinates: [ring] };
}

/** Throws on malformed XML or a CAP document missing its required parts. */
export function parseCap(xml: string): ParsedCap {
  const valid = XMLValidator.validate(xml);
  if (valid !== true) throw new Error(`Malformed CAP XML: ${valid.err.msg}`);

  const alert = parser.parse(xml).alert;
  const info = alert?.info;
  if (!alert?.identifier || !info || typeof info !== 'object') {
    throw new Error('Not a CAP alert: missing identifier or info');
  }

  const parameters: Record<string, string> = {};
  for (const p of info.parameter ?? []) {
    parameters[p.valueName] = clean(p.value) ?? '';
  }

  const areas: CapArea[] = (info.area ?? []).map((a: { areaDesc: string; polygon: string }) => ({
    description: clean(a.areaDesc) ?? '',
    geometry: polygonToGeoJson(a.polygon)
  }));

  return {
    identifier: clean(alert.identifier) ?? '',
    sent: clean(alert.sent) ?? '',
    event: clean(info.event) ?? '',
    headline: clean(info.headline) ?? '',
    description: clean(info.description) ?? '',
    instruction: clean(info.instruction),
    onset: clean(info.onset),
    expires: clean(info.expires),
    web: clean(info.web),
    capSeverity: clean(info.severity) ?? 'Unknown',
    parameters,
    areas
  };
}
