import { XMLParser } from 'fast-xml-parser';
import type { Alert, Severity } from '$lib/types';
import { parseCap, type ParsedCap } from '$lib/server/cap';

export const METSERVICE_ATOM_URL = 'https://alerts.metservice.com/cap/atom';

const atomParser = new XMLParser({
  removeNSPrefix: true,
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => name === 'entry' || name === 'link'
});

/**
 * MetService colour codes: Yellow = Watch, Orange = Warning, Red = extreme Warning
 * (every Thunderstorm Warning is red). https://about.metservice.com/about-severe-weather-warnings
 */
const COLOUR_SEVERITY: Record<string, Severity> = { yellow: 2, orange: 3, red: 4 };

const CAP_SEVERITY: Record<string, Severity> = { minor: 1, moderate: 2, severe: 3, extreme: 4 };

function severityFromHeadline(headline: string): Severity | undefined {
  const h = headline.toLowerCase();
  if (/thunderstorm warning|warning\s*-\s*red/.test(h)) return 4;
  if (/warning\s*-\s*orange/.test(h)) return 3;
  if (/watch/.test(h)) return 2;
  if (/advisory/.test(h)) return 1;
  if (/warning/.test(h)) return 3; // pre-colour alerts, e.g. the 2018 sample
  return undefined;
}

/** ColourCode is authoritative; headline, then raw CAP severity, are fallbacks. */
export function metserviceSeverity(cap: ParsedCap): Severity {
  const colour = cap.parameters.ColourCode?.toLowerCase();
  return (
    (colour && COLOUR_SEVERITY[colour]) ||
    severityFromHeadline(cap.headline) ||
    CAP_SEVERITY[cap.capSeverity.toLowerCase()] ||
    1
  );
}

function toAlert(cap: ParsedCap): Alert {
  return {
    id: cap.identifier,
    source: 'metservice',
    hazard: 'weather',
    title: cap.headline,
    description: cap.description,
    instruction: cap.instruction,
    severity: metserviceSeverity(cap),
    onset: cap.onset,
    expires: cap.expires,
    updated: cap.sent,
    sourceUrl: cap.web,
    areas: cap.areas,
    regions: []
  };
}

async function fetchText(fetchFn: typeof fetch, url: string): Promise<string> {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`GET ${url} failed with HTTP ${res.status}`);
  return res.text();
}

/**
 * Reads the MetService Atom index, then each linked CAP alert. A CAP alert that fails
 * to fetch or parse is skipped and logged; a failing index throws so callers can serve
 * stale data.
 */
export async function fetchMetServiceAlerts(fetchFn: typeof fetch = fetch): Promise<Alert[]> {
  const feed = atomParser.parse(await fetchText(fetchFn, METSERVICE_ATOM_URL)).feed;

  const urls: string[] = (feed?.entry ?? []).flatMap(
    (entry: { link?: { '@_rel'?: string; '@_href'?: string }[] }) =>
      (entry.link ?? [])
        .filter((l) => l['@_rel'] === 'related' && l['@_href'])
        .map((l) => l['@_href'] as string)
  );

  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        return toAlert(parseCap(await fetchText(fetchFn, url)));
      } catch (err) {
        console.error(`Skipping MetService CAP alert ${url}:`, err);
        return undefined;
      }
    })
  );
  return results.filter((a): a is Alert => a !== undefined);
}
