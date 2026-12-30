import { formatNzTime } from '$lib/time';
import type { AlertsResponse } from '$lib/types';

export type SourceBanner = {
  source: keyof AlertsResponse['sources'];
  kind: 'stale' | 'unavailable';
  text: string;
};

const NAMES = { metservice: 'MetService', geonet: 'GeoNet' } as const;

/** One banner per source that is not fresh. */
export function sourceBanners(sources: AlertsResponse['sources']): SourceBanner[] {
  const banners: SourceBanner[] = [];
  for (const source of ['metservice', 'geonet'] as const) {
    const s = sources[source];
    if (s.status === 'stale') {
      banners.push({
        source,
        kind: 'stale',
        text: `${NAMES[source]} data last updated at ${formatNzTime(s.asOf)}`
      });
    } else if (s.status === 'unavailable') {
      banners.push({ source, kind: 'unavailable', text: `${NAMES[source]} data is unavailable` });
    }
  }
  return banners;
}
