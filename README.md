# NZ Alert Map

A public, read-only map of current New Zealand hazards. It aggregates MetService weather watches and warnings and GeoNet earthquakes into one map and list, in the spirit of [natural-hazards.ch](https://www.natural-hazards.ch).

Status: early development. See [`docs/spec.md`](docs/spec.md) for the design and the GitHub issues for the work breakdown.

## How it works

A SvelteKit server fetches the MetService and GeoNet Atom feeds, follows each entry to its CAP 1.2 alert, and normalizes everything into one `Alert` model served from `/api/alerts`. The client polls that endpoint and renders alerts on a MapLibre map.

## Development

Requires the Node version in `.nvmrc`.

```sh
npm install
npm run dev
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`, `npm run format`.

Test fixtures with real feed samples are in `tests/fixtures/`.

## Data and attribution

- Weather warnings: [MetService](https://www.metservice.com), licensed CC BY 4.0.
- Earthquakes: [GeoNet](https://www.geonet.org.nz) / GNS Science, licensed CC BY 3.0 NZ.
