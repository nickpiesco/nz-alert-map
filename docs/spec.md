# NZ Alert Map: v1 Spec

A public, read-only hazard dashboard for New Zealand, in the spirit of natural-hazards.ch. It aggregates MetService weather watches and warnings and GeoNet earthquakes into one map and list.

## Goals and non-goals

**Goals**

- One map plus a list of current alerts, filterable by hazard type and region (see Amendments).
- Data comes from MetService and GeoNet CAP feeds, normalized into one model.
- Degrades gracefully when an upstream source fails.

**Non-goals (v1)**

- Accounts, user state, push notifications.
- Volcano, tsunami, river-level and fire sources. The model and adapter structure must make these easy to add later (volcano alert levels from GeoNet's API; tsunami from NEMA).
- A database.

## Architecture

- **Stack:** SvelteKit, Svelte 5, TypeScript, MapLibre (`svelte-maplibre-gl`), Vitest. Parsing with `fast-xml-parser`.
- **Server layer** fetches the Atom index for each source, then each linked CAP alert. A shared CAP parser feeds per-source adapters. The result is one normalized `Alert[]` served from `/api/alerts`.
- **Cache:** in-memory TTL of 1-2 minutes. Per source, keep the last good result.
- **Client** polls `/api/alerts` (about every 60s) and renders map, list and detail panel.
- **Hosting:** `adapter-node` in a Docker image on Fly.io, one machine in `syd`, `min_machines_running = 1`, auto-stop disabled (the cache and stale fallback live in process memory).

## Sources

| Source        | Index feed                                                           | Per-alert data | Geometry                        |
| ------------- | -------------------------------------------------------------------- | -------------- | ------------------------------- |
| MetService    | Atom, entries link to CAP (`alerts.metservice.com/cap/alert?id=...`) | CAP 1.2        | `<polygon>`                     |
| GeoNet quakes | Atom (`api.geonet.org.nz/cap/1.2/GPA1.0/feed/atom1.0/quake`)         | CAP 1.2        | `<circle>` (`lat,lng radiusKm`) |

Fixtures live in `tests/fixtures/` (`metserviceSample.xml`, `metserviceCapSample.xml`, `geonetSample.xml`, `geonetCapSample.xml`).

### GeoNet quake handling

- Many CAP messages exist per quake (same `2026p...` prefix, different suffix). Dedupe by quake ID and keep the latest message.
- Show quakes from the last 48h. There is no magnitude filter (see Amendments).

## Normalized model

```ts
type Hazard = 'weather' | 'quake'; // later: 'volcano' | 'tsunami'
type Severity = 1 | 2 | 3 | 4; // Advisory, Watch, Warning, Severe Warning

interface Alert {
  id: string;
  source: 'metservice' | 'geonet';
  hazard: Hazard;
  title: string;
  description: string;
  instruction?: string;
  severity: Severity;
  onset?: string; // ISO 8601
  expires?: string;
  updated: string;
  sourceUrl?: string;
  areas: { description: string; geometry: GeoJSON.Polygon }[];
  regions: string[]; // regional councils intersected, computed server-side
  quake?: { magnitude: number; depthKm: number };
}
```

Circles from CAP are converted to GeoJSON polygons so the map and region intersection treat all geometry alike.

### Severity mapping

- **MetService:** headline type (Advisory, Watch, Warning) combined with CAP `severity` determines the 4 levels.
- **GeoNet:** intensity word and magnitude determine the level.
- **Colors:** MetService-style yellow, orange and red (with a darker red for level 4).

## Regions

- Bundle a simplified GeoJSON of the 16 NZ regional council boundaries (open-licensed dataset, to be selected and its license recorded).
- Tag each alert with intersecting regions during normalization.
- `RegionSelector` filters the list and zooms the map.

## UI

- Dark Carto basemap. Warnings as severity-colored polygons. Quakes as circles scaled by magnitude.
- Clicking a feature opens a detail panel (headline, description, instruction, expiry). List and map stay in sync.
- Filters: hazard type and region (see Amendments).
- Times displayed in `Pacific/Auckland`.
- Responsive. Details appear in a bottom sheet on mobile.
- Footer carries CC BY attribution for MetService (CC BY 4.0) and GeoNet (CC BY 3.0 NZ).

## Failure behavior

- If a source fetch fails, serve that source's last good data and show a per-source banner, e.g. "MetService data is stale as of 10:42".
- If a single CAP alert fails to fetch or parse, skip it, log it, and keep the rest.
- No data at all for a source (cold start plus failure) shows an explicit unavailable state, not an empty map.

## Testing

- Vitest, built test-first against the fixtures: CAP parsing, severity mapping, circle-to-polygon, quake dedupe, region tagging, cache and stale fallback.

## Tickets (tracer-bullet slices)

Each ticket lists what blocks it.

1. **CAP parser and `Alert` model.** Parse the two CAP fixtures into `Alert`, including polygon and circle geometry. _Blocked by: none._
2. **MetService adapter.** Parse the Atom index, fetch each CAP, map severity. _Blocked by: 1._
3. **GeoNet adapter.** Atom index, quake dedupe, 48h window, magnitude and severity mapping. _Blocked by: 1._
4. **`/api/alerts` endpoint.** Aggregate adapters, TTL cache, per-source stale fallback and status metadata. _Blocked by: 2, 3._
5. **Map layers.** Fetch from the endpoint, render polygons and quake circles by severity. _Blocked by: 4._
6. **Detail panel and list.** List synced with the map, click-through details, NZ time display. _Blocked by: 5._
7. **Regions and filters.** Region dataset, server-side tagging, `RegionSelector`, hazard filter. _Blocked by: 4 (tagging), 6 (UI)._
8. **Resilience UI.** Stale and unavailable banners, client polling. _Blocked by: 4, 6._
9. **Responsive layout and attribution.** Mobile bottom sheet, footer attribution. _Blocked by: 6._
10. **Deploy.** Dockerfile, `adapter-node`, `fly.toml` (`syd`, always on). _Blocked by: 4._

## Amendments

### 2027-01-01: filters reduced to hazard type (and region)

Decided while building ticket 5 (issue #5), after the first draft of this spec. The severity and quake magnitude filters and the M4+ magnitude default are dropped, and the text above has been edited to match.

- **Why:** with two hazards and a short feed there was too little to filter. GeoNet's CAP feed only carries quakes of moderate intensity or higher, so a magnitude cut adds little. The hazard control follows the single-select pattern of natural-hazards.ch ("All hazards" plus one hazard), which will scale when volcano and tsunami arrive. Severity is already visible in the list order and map colours.
- **Consequence:** every quake in the feed is shown, not only M4+.
- **Reversible:** this was explicitly a try-it-and-see decision. Restoring a filter means adding it back to `FilterState` in `src/lib/filters.ts` and the controls in `AlertFilters.svelte`. The removed implementations are in the git history of those two files.
