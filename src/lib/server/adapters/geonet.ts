import { XMLParser } from 'fast-xml-parser';
import type { Alert, Severity } from '$lib/types';
import { parseCap, type ParsedCap } from '$lib/server/cap';
import { fetchText } from '$lib/server/http';

export const GEONET_ATOM_URL = 'https://api.geonet.org.nz/cap/1.2/GPA1.0/feed/atom1.0/quake';

export interface GeoNetOptions {
  /** Clock, injectable for tests. */
  now?: Date;
  /** Defaults to M4. */
  minMagnitude?: number;
  /** Defaults to 48. */
  windowHours?: number;
}

const atomParser = new XMLParser({
  removeNSPrefix: true,
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  isArray: (name) => name === 'entry' || name === 'link'
});

/**
 * GeoNet's public intensity scale (https://www.geonet.org.nz/earthquake/intensity):
 * MMI 1-2 unnoticeable, 3 weak, 4 light, 5 moderate, 6 strong, 7+ severe/extreme.
 * The CAP feed only carries quakes of intensity moderate or higher. CAP `severity` is
 * not used: it is `Minor` even for a "strong" quake.
 */
const INTENSITY_SEVERITY: Record<string, Severity> = {
  unnoticeable: 1,
  weak: 1,
  light: 1,
  moderate: 2,
  strong: 3,
  severe: 4,
  extreme: 4
};

export function geonetSeverity(cap: ParsedCap): Severity {
  const byWord = INTENSITY_SEVERITY[(cap.parameters.Intensity ?? '').toLowerCase()];
  if (byWord) return byWord;
  const mmi = Number(cap.parameters.MMI);
  if (mmi >= 7) return 4;
  if (mmi >= 6) return 3;
  if (mmi >= 5) return 2;
  return 1;
}

/**
 * GeoNet headlines read "Quake 15 km east of Seddon , intensity strong, approx. M4.7, depth
 * 12 km Sat May 30 2026 10:56 AM (NZST).". Intensity, magnitude, depth and time are shown
 * elsewhere, so the title keeps only the location line.
 */
function cleanHeadline(headline: string): string {
  return headline.replace(/\s*,\s*(intensity|approx\.).*$/is, '').trim();
}

interface QuakeAlert {
  alert: Alert;
  /** Quake origin time, epoch ms. */
  time: number;
}

function toQuakeAlert(cap: ParsedCap): QuakeAlert {
  const p = cap.parameters;
  const [lat, lng] = (p.LatitudeLongitude ?? '').split(',').map(Number);
  const magnitude = Number(p.Magnitude);
  if (
    !p.PublicID ||
    !Number.isFinite(magnitude) ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    throw new Error(`GeoNet CAP ${cap.identifier} lacks PublicID, Magnitude or LatitudeLongitude`);
  }
  const onset = p.Time ?? cap.onset;
  return {
    time: Date.parse(onset ?? cap.sent),
    alert: {
      id: p.PublicID,
      source: 'geonet',
      hazard: 'quake',
      title: cleanHeadline(cap.headline),
      description: cap.description,
      instruction: cap.instruction,
      severity: geonetSeverity(cap),
      onset,
      expires: cap.expires,
      updated: cap.sent,
      sourceUrl: cap.web,
      areas: cap.areas,
      regions: [],
      quake: { magnitude, depthKm: Number(p.Depth), epicentre: { lat, lng } }
    }
  };
}

type Link = { '@_rel'?: string; '@_type'?: string; '@_href'?: string };

/**
 * Reads the GeoNet quake Atom index. Each quake has many CAP messages (`<quakeId>.<n>`);
 * only the most recently updated one per quake is fetched. Quakes older than the window
 * or below the magnitude cutoff are dropped. A failing CAP is skipped and logged; a
 * failing index throws. An empty index is a valid "no quakes" answer.
 */
export async function fetchGeoNetAlerts(
  fetchFn: typeof fetch = fetch,
  { now = new Date(), minMagnitude = 4, windowHours = 48 }: GeoNetOptions = {}
): Promise<Alert[]> {
  const feed = atomParser.parse(await fetchText(fetchFn, GEONET_ATOM_URL)).feed;

  const latestByQuake = new Map<string, { updated: number; url: string }>();
  for (const entry of feed?.entry ?? []) {
    const quakeId = /quakes\/([^./]+)/.exec(String(entry.id))?.[1];
    const url = (entry.link as Link[] | undefined)?.find(
      (l) => l['@_type'] === 'application/cap+xml'
    )?.['@_href'];
    const updated = Date.parse(entry.updated);
    if (!quakeId || !url) continue;
    if (updated > (latestByQuake.get(quakeId)?.updated ?? -Infinity)) {
      latestByQuake.set(quakeId, { updated, url });
    }
  }

  const since = now.getTime() - windowHours * 3_600_000;
  const results = await Promise.all(
    [...latestByQuake.values()].map(async ({ url }) => {
      try {
        return toQuakeAlert(parseCap(await fetchText(fetchFn, url)));
      } catch (err) {
        console.error(`Skipping GeoNet CAP alert ${url}:`, err);
        return undefined;
      }
    })
  );

  return results
    .filter((r): r is QuakeAlert => r !== undefined)
    .filter((r) => r.time >= since && (r.alert.quake?.magnitude ?? 0) >= minMagnitude)
    .map((r) => r.alert);
}
