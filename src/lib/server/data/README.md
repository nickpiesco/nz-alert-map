# Regional council boundaries

`regions.geojson` holds the 16 NZ regional councils, used to tag alerts with the regions they intersect.

- **Source:** Stats NZ, "Regional Council 2025" (boundaries as at 1 January 2025), https://datafinder.stats.govt.nz/layer/120946-regional-council-2025/
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/. Attribution: "Source: Stats NZ (CC BY 4.0)". The visible footer wording is tracked in issue #7.
- **Variant:** the full (unclipped) layer, so each region extends over the sea and offshore alerts still land in a region.
- **How it was produced:** queried as GeoJSON from the Stats NZ ArcGIS FeatureServer (`.../Regional_Council_2025/FeatureServer/0/query`) with `outSR=4326`, `maxAllowableOffset=0.005` (about 500 m of generalisation) and `geometryPrecision=4`. Then:
  - dropped "Area Outside Region" (the Chatham Islands Territory), so an alert touching only that area gets no region
  - kept only a `name` property, with the " Region" suffix removed (for example "Northland", "Auckland")
