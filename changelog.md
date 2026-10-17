# Changelog

All notable changes to this project are documented in this file.

## [2026.10.17.45] - 2026-10-17

### Changed
- The GIS house-number buttons are hidden from the segment checks toolbar for now (`HOUSE_NUMBERS_ENABLED = false`).

## [2026.10.5.44] - 2026-10-05

### Added
- Segment checks toolbar: selecting a single SA segment shows a "wmeZA segment checks" box in the edit panel with:
  - **GIS name check** (Cape Town): compares the segment's name with the City of Cape Town street name running along it. Shows ✓ on a match, a warning with the GIS name on a mismatch or when the segment has no name, and a Copy button for the GIS name. Street types (Rd, St, Ave, Weg, …) and bracketed routes (`Main Reef Rd (R41 W)`) are ignored when comparing. Nothing is renamed automatically.
  - **Speed limit and route checks**: missing speed limits per direction (a warning on Freeways, Highways and Ramps; a note elsewhere, since the SA guide says to leave limits blank until confirmed), limits outside a sane range for the road type or not a multiple of 10, Freeways/Major Highways with no N/R/M route in their names, malformed routes (`N-1`, `r 300` → `N1`, `R300`), and routes on a lower road type than the guide expects (e.g. an N route on a Primary Street).
  - **GIS house numbers** (Cape Town and eThekwini): finds municipal address points for the segment's street within 40 m (skipping numbers the segment already has, and points closer to another segment of the same street) and offers "Add N house numbers from CoCT GIS". Each number is placed at its GIS point so WME works out the side. Needs zoom 17+, and is limited to 200 at a time.
- `wmeZA Segment Checks` map layer (Layers panel): at zoom 17+, highlights segments in view with a GIS name mismatch (red), a missing name where GIS has one (orange), or a speed limit/route warning (purple). It refreshes on pan, after edits and after undo.

### Changed
- GIS datasets can now be loaded for the segment checks without switching their overlay layer on. The toolbar asks before downloading street name or address data (loaded once per session). The Segment Checks layer loads street names automatically.

## [2026.10.4.43] - 2026-10-04

### Added
- Bulk lock levels: selecting several places now shows "Apply suggested locks to N places", which sets each place to its own suggested level (capped at your editor rank, and never lowering an existing lock).
- `@updateURL` / `@downloadURL` so script managers pick up new versions automatically.

### Changed
- Places with several categories are now suggested the highest lock level across all of them (e.g. Gas Station + Convenience Store → Level 3), instead of only checking the first category.
- GIS overlay layers are indexed into a 0.01° spatial grid when loaded, so panning only checks features near the view instead of scanning the whole dataset. Pan/zoom refreshes are also debounced (150 ms).

### Fixed
- Removed fuzzy substring category matching, which gave wrong suggestions (e.g. Parking Lot matched "park" and was suggested Level 3). Parking Lot is now explicitly Level 1, and US-spelled WME category names (Religious Center, Convention / Event Center, Organization or Association, Kindergarden) are mapped explicitly.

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
