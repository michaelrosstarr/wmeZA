# Changelog

All notable changes to this project are documented in this file.

## [2026.9.3.42] - 2026-09-03

### Added
- eThekwini Street Addresses GIS overlay layer, rendered as labelled points the same way as CoCT Street Addresses (viewport-windowed, `minZoom: 19`), using a blue color scheme to stay visually distinct from the CoCT layer.

## [2026.9.3.41] - 2026-09-03

### Changed
- All GIS overlay layers (Speed Bumps, Pedestrian Crossings, Raised Intersections) now use the same viewport-windowed rendering as Street Names/Street Addresses: each dataset is fetched once and cached in memory, but only the features inside the current map view are added to the map, refreshing on pan/zoom. Previously these three layers loaded their entire dataset onto the map at once.

## [2026.9.3.40] - 2026-09-03

### Added
- GIS data overlay layers, each toggleable from WME's native Layers panel:
  - City of Cape Town Speed Bumps
  - City of Cape Town Pedestrian Crossings
  - City of Cape Town Raised Intersections
  - City of Cape Town Street Names, rendered along the segment with a color unique to each street name so same-named segments and their labels can be matched at a glance
  - City of Cape Town Street Addresses, rendered as labelled points
- Multi-layer overlay support via a single `OVERLAY_LAYERS` config array, so new GeoJSON layers can be added without touching the loading/rendering logic.
- Lazy loading per layer: a layer's GeoJSON is only fetched the first time its checkbox is enabled, then cached in the map layer for the rest of the session.
- Viewport-windowed rendering (`kind: 'viewport'`) for large layers (Street Names, Street Addresses): the full dataset is parsed once and cached in memory, but only the features inside the current map view - and, past each layer's `minZoom`, none at all when zoomed out further - are actually added to the map, refreshing on pan/zoom so these multi-hundred-thousand-feature layers stay fast.
- Per-layer enabled/disabled state persisted to `localStorage`, so a layer left checked stays checked (and reloads its data) on the next WME session.
- `GM_xmlhttpRequest` fallback for overlay hosts that don't send `Access-Control-Allow-Origin`: a layer is fetched with a plain `fetch()` first, and only falls back to `GM_xmlhttpRequest` if that fails, so well-configured (CORS-enabled) hosts are unaffected.
- Automatic flattening of `MultiPoint`/`MultiLineString`/`MultiPolygon` GeoJSON geometries into single-part features, since the WME SDK only accepts `Point`/`LineString`/`Polygon`.

### Changed
- `@grant` changed from `none` to `unsafeWindow` + `GM_xmlhttpRequest` (with `@connect storage.wazesouth.africa`) to support the CORS fallback above. This sandboxes the script under Tampermonkey/Violentmonkey, so all references to the page's injected globals (`getWmeSdk`, `SDK_INITIALIZED`) now go through a `pageWindow` helper (`unsafeWindow` when available, `window` otherwise) instead of `window` directly.

## [1.0.0] - 2026-08-27

### Added
- Automatic lock-level suggestion toolbar for Places (venues) in South Africa: on selecting a place, compares its category against a South Africa community lock-level guide and offers a one-click "Apply Level N lock" button, capped to the current user's max editable rank.
