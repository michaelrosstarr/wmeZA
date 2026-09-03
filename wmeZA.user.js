// ==UserScript==
// @name         wmeZA
// @namespace    https://github.com/michaelrosstarr/wmeZA
// @version      2026.9.3.40
// @license      MIT
// @description  A Script specifically for the Waze Community in South Africa
// @author       michaelrosstarr
// @match        https://www.waze.com/editor*
// @match        https://www.waze.com/*/editor*
// @match        https://beta.waze.com/editor*
// @match        https://beta.waze.com/*/editor*
// @run-at       document-idle
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @connect      storage.wazesouth.africa
// ==/UserScript==

(function () {
  'use strict';

  const SCRIPT_ID = 'wmeZA';
  const SCRIPT_NAME = 'wmeZA';
  const TOOLBAR_ID = 'wmeza-lock-toolbar';
  const GUIDE_URL = 'https://wazesouth.africa/guides/places/lock-levels.html';

  const SA_COUNTRY_NAMES = new Set(['south africa']);
  const SA_COUNTRY_ABBRS = new Set(['za', 'sf']);

  const GUIDE_LEVELS_BY_LABEL = {
    'college / university': 3, university: 3, college: 3,
    school: 2,
    'convention / events centre': 1, 'convention centre': 1, 'events centre': 1,
    government: 4,
    library: 2,
    'city hall': 2,
    'organisation / association': 1, organisation: 1, association: 1,
    'prison / correctional facility': 4, prison: 4,
    courthouse: 3,
    cemetery: 2,
    'fire dept': 3, 'fire department': 3,
    'police station': 3,
    military: 4,
    'hospital / medical care': 4, hospital: 4, 'medical care': 4,
    'post office': 2,
    'religious centre': 2,
    kindergarten: 1,
    'factory / industrial': 1, factory: 1, industrial: 1,
    'embassy / consulate': 3, embassy: 3, consulate: 3,
    'information point': 1,
    'emergency shelter': 1,
    'garage / automotive shop': 1, garage: 1, 'automotive shop': 1,
    'car wash': 1,
    'charging station': 3,
    'gas station': 3,
    'train station': 2,
    'bus station': 2,
    'subway station': 2,
    airport: 4,
    'toll gantry': 4,
    'taxi station': 1,
    'junction / interchange': 4, junction: 4, interchange: 4,
    'seaport / marina / harbor': 3, seaport: 3, marina: 3, harbor: 3, harbour: 3,
    'ferry pier': 1,
    tunnel: 3,
    bridge: 3,
    'arts & crafts': 1,
    atm: 1,
    'bank / financial': 1, bank: 1, financial: 1,
    'car dealership': 2,
    'car rental': 1,
    'convenience store': 1,
    'currency exchange': 1,
    'department store': 1,
    electronics: 1,
    'fashion and clothing': 1,
    flowers: 1,
    'furniture / home store': 1, furniture: 1, 'home store': 1,
    gifts: 1,
    'gym / fitness': 1, gym: 1, fitness: 1,
    'hardware store': 1,
    jewelry: 1,
    'laundry / dry cleaning': 1, laundry: 1, 'dry cleaning': 1,
    market: 1,
    'music store': 1,
    'personal care': 1,
    'pet store / veterinarian': 1, 'pet store': 1, veterinarian: 1,
    pharmacy: 1,
    photography: 1,
    'shopping center': 1, 'shopping centre': 1,
    'sporting goods': 1,
    'supermarket / grocery': 1, supermarket: 1, grocery: 1,
    'swimming pool': 1,
    'toy store': 1,
    'travel agency': 1,
    bakery: 1,
    bar: 1,
    'coffee shop': 1,
    dessert: 1,
    'fast food': 1,
    'food court': 1,
    'ice cream': 1,
    restaurant: 1,
    'art gallery': 1,
    casino: 2,
    club: 1,
    'game club': 1,
    'movie theater': 2, 'movie theatre': 2,
    museum: 2,
    'music venue': 1,
    'performing arts venue': 1,
    'racing track': 3,
    'stadium / arena': 2, stadium: 2, arena: 2,
    'theme park': 1,
    theater: 2, theatre: 2,
    'tourist attraction / historic site': 2, 'tourist attraction': 2, 'historic site': 2,
    'zoo / aquarium': 2, zoo: 2, aquarium: 2,
    hotel: 1,
    hostel: 1,
    'camping / caravanning': 1, camping: 1, caravanning: 1,
    'cottage / cabin': 1, cottage: 1, cabin: 1,
    'bed & breakfast': 1,
    beach: 1,
    'golf course': 1,
    park: 3,
    playground: 1,
    plaza: 1,
    promenade: 1,
    'ski area': 1,
    'sports court': 1,
    farm: 2,
    'forest / grove': 1, forest: 1, grove: 1,
    island: 3,
    'river / stream': 3, river: 3, stream: 3,
    canal: 1,
    'swamp / marsh': 1, swamp: 1, marsh: 1,
    dam: 1
  };

  const DEBUG = false;

  const pageWindow = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  const OVERLAY_STORAGE_PREFIX = 'wmeZA:overlay:';

  const OVERLAY_LAYERS = [
    {
      id: 'coct-speedbumps',
      label: 'CoCT Speed Bumps',
      url: 'https://storage.wazesouth.africa/gis-layers/coct-speedbumps.geojson',
      style: {
        strokeColor: '#ff6f00',
        strokeWidth: 2,
        fillColor: '#ff6f00',
        fillOpacity: 0.6,
        pointRadius: 5
      }
    },
    {
      id: 'coct-pedestrian-crossings',
      label: 'CoCT Pedestrian Crossings',
      url: 'https://storage.wazesouth.africa/gis-layers/coct-pedestrian-crossing.geojson',
      style: {
        strokeColor: '#1e88e5',
        strokeWidth: 2,
        fillColor: '#1e88e5',
        fillOpacity: 0.6,
        pointRadius: 5
      }
    },
    {
      id: 'coct-raised-intersections',
      label: 'CoCT Raised Intersections',
      url: 'https://storage.wazesouth.africa/gis-layers/coct-raised-intersections.geojson',
      style: {
        strokeColor: '#8e24aa',
        strokeWidth: 2,
        fillColor: '#8e24aa',
        fillOpacity: 0.6,
        pointRadius: 5
      }
    },
    {
      id: 'coct-streetnames',
      label: 'CoCT Street Names',
      url: 'https://storage.wazesouth.africa/gis-layers/coct-streetnames.geojson',
      kind: 'viewport',
      minZoom: 17,
      styleContext: {
        getStreetLabel: ({ feature }) => (feature?.properties?.STR_NAME ? `${feature.properties.STR_NAME}` : ''),
        getStreetColor: ({ feature }) => colorForStreetName(feature?.properties?.STR_NAME || '')
      },
      style: {
        strokeColor: '${getStreetColor}',
        strokeWidth: 3,
        strokeOpacity: 0.9,
        strokeDashstyle: 'dash',
        label: '${getStreetLabel}',
        labelAlign: 'cm',
        labelYOffset: 14,
        fontColor: '${getStreetColor}',
        fontSize: '12px',
        fontWeight: 'bold',
        labelOutlineColor: '#ffffff',
        labelOutlineWidth: 4
      }
    },
    {
      id: 'coct-street-addresses',
      label: 'CoCT Street Addresses',
      url: 'https://storage.wazesouth.africa/gis-layers/coct-street-address.geojson',
      kind: 'viewport',
      minZoom: 19,
      styleContext: {
        getAddressLabel: ({ feature }) => feature?.properties?.label || ''
      },
      style: {
        pointRadius: 3,
        fillColor: '#43a047',
        fillOpacity: 0.8,
        strokeColor: '#2e7d32',
        strokeWidth: 1,
        label: '${getAddressLabel}',
        labelAlign: 'cm',
        labelYOffset: -12,
        fontColor: '#2e7d32',
        fontSize: '11px',
        fontWeight: 'bold',
        labelOutlineColor: '#ffffff',
        labelOutlineWidth: 3
      }
    }
  ];

  const overlayLayerState = new Map();

  let sdk = null;
  let categoryNameById = new Map();

  function debugLog(...args) {
    if (DEBUG) console.log('[wmeZA]', ...args);
  }

  function normalize(text) {
    return String(text || '').trim().toLowerCase();
  }

  function isSouthAfricaCountry(country) {
    if (!country) return false;
    return SA_COUNTRY_NAMES.has(normalize(country.name)) || SA_COUNTRY_ABBRS.has(normalize(country.abbr));
  }

  const ID_KEY_CANDIDATES = ['id', 'subCategoryId', 'mainCategoryId', 'categoryId', 'value'];
  const NAME_KEY_CANDIDATES = ['name', 'label', 'localizedName', 'title', 'text'];

  function pickFirstDefined(obj, keys) {
    for (const key of keys) {
      if (obj[key] != null) return obj[key];
    }
    return undefined;
  }

  function loadVenueCategories() {
    try {
      const mainCategories = sdk.DataModel.Venues.getVenueMainCategories() || [];
      const subCategories = sdk.DataModel.Venues.getVenueSubCategories() || [];

      if (mainCategories[0]) debugLog('Sample main category raw object:', mainCategories[0], 'keys:', Object.keys(mainCategories[0]));
      if (subCategories[0]) debugLog('Sample sub category raw object:', subCategories[0], 'keys:', Object.keys(subCategories[0]));

      const entries = [...mainCategories, ...subCategories].map((c) => [
        pickFirstDefined(c, ID_KEY_CANDIDATES),
        pickFirstDefined(c, NAME_KEY_CANDIDATES)
      ]);
      categoryNameById = new Map(entries.filter(([id]) => id != null));

      debugLog(
        `Loaded ${mainCategories.length} main + ${subCategories.length} sub venue categories ` +
        `(${categoryNameById.size} usable entries):`,
        Array.from(categoryNameById.entries())
      );
    } catch (err) {
      console.error('[wmeZA] Failed to load venue categories', err);
    }
  }

  function suggestedLevelForCategory(categoryId) {
    const rawName = categoryNameById.get(categoryId);
    const name = normalize(rawName);
    debugLog(`Looking up suggestion for categoryId="${categoryId}" -> name="${rawName}" -> normalized="${name}"`);

    if (!name) {
      debugLog('No category name resolved (categoryId not found in categoryNameById map) - no suggestion.');
      return null;
    }

    if (GUIDE_LEVELS_BY_LABEL[name] != null) {
      debugLog(`Exact match on full name "${name}" -> level ${GUIDE_LEVELS_BY_LABEL[name]}`);
      return GUIDE_LEVELS_BY_LABEL[name];
    }

    for (const part of name.split('/')) {
      const trimmed = part.trim();
      if (GUIDE_LEVELS_BY_LABEL[trimmed] != null) {
        debugLog(`Matched split part "${trimmed}" (from "${name}") -> level ${GUIDE_LEVELS_BY_LABEL[trimmed]}`);
        return GUIDE_LEVELS_BY_LABEL[trimmed];
      }
    }

    for (const key of Object.keys(GUIDE_LEVELS_BY_LABEL)) {
      if (name.includes(key) || key.includes(name)) {
        debugLog(`Fuzzy contains-match: guide key "${key}" <-> category name "${name}" -> level ${GUIDE_LEVELS_BY_LABEL[key]}`);
        return GUIDE_LEVELS_BY_LABEL[key];
      }
    }

    debugLog(`No match found in GUIDE_LEVELS_BY_LABEL for "${name}" - no suggestion shown.`);
    return null;
  }

  // Deterministic name -> color, so every segment/label of the same street always gets the
  // same color and different streets are (usually) visually distinct from one another.
  function colorForStreetName(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 75%, 38%)`;
  }

  function* singlePartGeometries(geometry) {
    switch (geometry.type) {
      case 'Point':
      case 'LineString':
      case 'Polygon':
        yield geometry;
        return;
      case 'MultiPoint':
        for (const coordinates of geometry.coordinates) yield { type: 'Point', coordinates };
        return;
      case 'MultiLineString':
        for (const coordinates of geometry.coordinates) yield { type: 'LineString', coordinates };
        return;
      case 'MultiPolygon':
        for (const coordinates of geometry.coordinates) yield { type: 'Polygon', coordinates };
        return;
      default:
        debugLog(`Skipping unsupported overlay geometry type "${geometry.type}".`);
    }
  }

  function overlayLayerName(layerId) {
    return `wmeza-gis-overlay-${layerId}`;
  }

  function toSdkFeatures(layerName, geoJsonFeatureCollection) {
    const sdkFeatures = [];
    (geoJsonFeatureCollection.features || []).forEach((feature, featureIndex) => {
      if (!feature.geometry) return;
      let partIndex = 0;
      for (const geometry of singlePartGeometries(feature.geometry)) {
        sdkFeatures.push({
          type: 'Feature',
          id: `${layerName}-${featureIndex}-${partIndex}`,
          geometry,
          properties: feature.properties || {}
        });
        partIndex += 1;
      }
    });
    return sdkFeatures;
  }

  function isOverlayLayerEnabledByDefault(layerId) {
    try {
      return localStorage.getItem(OVERLAY_STORAGE_PREFIX + layerId) === 'true';
    } catch (err) {
      return false;
    }
  }

  function saveOverlayLayerEnabled(layerId, enabled) {
    try {
      localStorage.setItem(OVERLAY_STORAGE_PREFIX + layerId, String(enabled));
    } catch (err) {
      debugLog('Failed to persist overlay layer state', err);
    }
  }

  function gmFetchText(url) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('GM_xmlhttpRequest is not available'));
        return;
      }
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        onload: (res) => {
          if (res.status >= 200 && res.status < 300) resolve(res.responseText);
          else reject(new Error(`HTTP ${res.status}`));
        },
        onerror: () => reject(new Error('GM_xmlhttpRequest network error')),
        ontimeout: () => reject(new Error('GM_xmlhttpRequest timed out'))
      });
    });
  }

  async function fetchGeoJson(url) {
    // Plain fetch only works when the host sends Access-Control-Allow-Origin - WME pages
    // can't read cross-origin responses without it, and fetch fails with a generic network
    // error (not a JSON parse error) even when the body is valid GeoJSON. Fall back to
    // GM_xmlhttpRequest, which isn't subject to page-context CORS, for hosts that don't.
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (err) {
      debugLog(`Plain fetch failed for ${url} (${err.message}) - trying GM_xmlhttpRequest fallback.`);
      const text = await gmFetchText(url);
      return JSON.parse(text);
    }
  }

  async function loadOverlayLayerData(layerConfig) {
    const state = overlayLayerState.get(layerConfig.id);
    if (state.loaded || state.loading) return;

    state.loading = true;
    try {
      const geoJson = await fetchGeoJson(layerConfig.url);
      const layerName = overlayLayerName(layerConfig.id);
      const sdkFeatures = toSdkFeatures(layerName, geoJson);
      sdk.Map.addFeaturesToLayer({ layerName, features: sdkFeatures });
      state.loaded = true;
      debugLog(`Loaded ${sdkFeatures.length} overlay feature part(s) into "${layerName}".`);
    } catch (err) {
      console.error(`[wmeZA] Failed to load overlay layer "${layerConfig.label}":`, err);
      sdk.LayerSwitcher.setLayerCheckboxChecked({ name: layerConfig.label, isChecked: false });
      setOverlayLayerEnabled(layerConfig, false);
    } finally {
      state.loading = false;
    }
  }

  // Recursively walks a Point/LineString/Polygon geometry's nested coordinate arrays down
  // to [x, y] pairs, returning a [minX, minY, maxX, maxY] bounding box.
  function geometryBBox(geometry) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const visit = (coords) => {
      if (typeof coords[0] === 'number') {
        const [x, y] = coords;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      } else {
        coords.forEach(visit);
      }
    };
    visit(geometry.coordinates);

    return [minX, minY, maxX, maxY];
  }

  function bboxesIntersect(a, b) {
    return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
  }

  // Only adds the features currently inside the map view to the layer (and only once zoomed
  // past layerConfig.minZoom), removing ones that scrolled out. Keeps a dataset with tens of
  // thousands of features from ever having more than a few hundred actually rendered.
  function refreshViewportLayer(layerConfig) {
    const state = overlayLayerState.get(layerConfig.id);
    if (!state.enabled || !state.rawFeatures) return;

    const layerName = overlayLayerName(layerConfig.id);

    if (sdk.Map.getZoomLevel() < layerConfig.minZoom) {
      if (state.visibleFeatureIds.size > 0) {
        sdk.Map.removeAllFeaturesFromLayer({ layerName });
        state.visibleFeatureIds.clear();
      }
      return;
    }

    const extent = sdk.Map.getMapExtent();
    const nextVisible = state.rawFeatures.filter(({ bbox }) => bboxesIntersect(bbox, extent));
    const nextIds = new Set(nextVisible.map(({ feature }) => feature.id));

    const idsToRemove = [...state.visibleFeatureIds].filter((id) => !nextIds.has(id));
    const featuresToAdd = nextVisible
      .filter(({ feature }) => !state.visibleFeatureIds.has(feature.id))
      .map(({ feature }) => feature);

    if (idsToRemove.length) sdk.Map.removeFeaturesFromLayer({ layerName, featureIds: idsToRemove });
    if (featuresToAdd.length) sdk.Map.addFeaturesToLayer({ layerName, features: featuresToAdd });

    state.visibleFeatureIds = nextIds;
  }

  function refreshAllViewportLayers() {
    OVERLAY_LAYERS.filter((layer) => layer.kind === 'viewport').forEach(refreshViewportLayer);
  }

  async function loadViewportLayerData(layerConfig) {
    const state = overlayLayerState.get(layerConfig.id);
    if (state.rawFeatures || state.loading) return;

    state.loading = true;
    try {
      const geoJson = await fetchGeoJson(layerConfig.url);
      const layerName = overlayLayerName(layerConfig.id);
      state.rawFeatures = toSdkFeatures(layerName, geoJson).map((feature) => ({
        feature,
        bbox: geometryBBox(feature.geometry)
      }));
      debugLog(`Cached ${state.rawFeatures.length} feature part(s) for viewport layer "${layerName}".`);
      refreshViewportLayer(layerConfig);
    } catch (err) {
      console.error(`[wmeZA] Failed to load overlay layer "${layerConfig.label}":`, err);
      sdk.LayerSwitcher.setLayerCheckboxChecked({ name: layerConfig.label, isChecked: false });
      setOverlayLayerEnabled(layerConfig, false);
    } finally {
      state.loading = false;
    }
  }

  function setOverlayLayerEnabled(layerConfig, enabled) {
    const state = overlayLayerState.get(layerConfig.id);
    state.enabled = enabled;
    saveOverlayLayerEnabled(layerConfig.id, enabled);

    if (layerConfig.kind === 'viewport') {
      if (!enabled) {
        sdk.Map.removeAllFeaturesFromLayer({ layerName: overlayLayerName(layerConfig.id) });
        state.visibleFeatureIds.clear();
      } else if (state.rawFeatures) {
        refreshViewportLayer(layerConfig);
      } else {
        loadViewportLayerData(layerConfig);
      }
      return;
    }

    sdk.Map.setLayerVisibility({ layerName: overlayLayerName(layerConfig.id), visibility: enabled });
    if (enabled) loadOverlayLayerData(layerConfig);
  }

  function handleOverlayCheckboxToggle(event) {
    const layerConfig = OVERLAY_LAYERS.find((layer) => layer.label === event.name);
    if (!layerConfig) return;
    setOverlayLayerEnabled(layerConfig, event.checked);
  }

  function registerOverlayLayers() {
    OVERLAY_LAYERS.forEach((layerConfig) => {
      const layerName = overlayLayerName(layerConfig.id);
      sdk.Map.addLayer({
        layerName,
        styleContext: layerConfig.styleContext,
        styleRules: [{ style: layerConfig.style }],
        zIndexing: true
      });
      // Viewport layers stay visible throughout - what's shown is controlled by which
      // features are added/removed, not the layer's visibility flag.
      sdk.Map.setLayerVisibility({ layerName, visibility: layerConfig.kind === 'viewport' });
      overlayLayerState.set(layerConfig.id, {
        loaded: false,
        loading: false,
        enabled: false,
        rawFeatures: null,
        visibleFeatureIds: new Set()
      });

      const enabledByDefault = isOverlayLayerEnabledByDefault(layerConfig.id);
      sdk.LayerSwitcher.addLayerCheckbox({ name: layerConfig.label, isChecked: enabledByDefault });
      if (enabledByDefault) setOverlayLayerEnabled(layerConfig, true);
    });
  }

  function removeToolbar() {
    const existing = document.getElementById(TOOLBAR_ID);
    if (existing) existing.remove();
  }

  function getSelectedVenues() {
    const selection = sdk.Editing.getSelection();
    debugLog('sdk.Editing.getSelection() ->', selection);
    if (selection?.objectType !== 'venue' || !selection.ids?.length) {
      return [];
    }
    const venues = selection.ids
      .map((venueId) => sdk.DataModel.Venues.getById({ venueId }))
      .filter(Boolean);
    debugLog(`Resolved ${venues.length} venue(s) from selection:`, venues);
    return venues;
  }

  function venuesAreAllInSouthAfrica(venues) {
    return venues.length > 0 && venues.every((venue) => {
      try {
        const address = sdk.DataModel.Venues.getAddress({ venueId: venue.id });
        const country = address?.country;
        const isSA = isSouthAfricaCountry(country);
        debugLog(`Venue ${venue.id} country =`, country, '-> isSouthAfrica =', isSA);
        return isSA;
      } catch (err) {
        console.error('[wmeZA] Failed to read venue address', err);
        return false;
      }
    });
  }

  function getMaxLevelForCurrentUser() {
    try {
      const userInfo = sdk.State.getUserInfo();
      debugLog('sdk.State.getUserInfo() ->', userInfo);
      if (!userInfo || typeof userInfo.rank !== 'number') return 4;
      const maxLevel = Math.min(userInfo.rank + 1, 4);
      debugLog(`User rank = ${userInfo.rank} -> max settable lock level = ${maxLevel}`);
      return maxLevel;
    } catch (err) {
      console.error('[wmeZA] Failed to read current user rank', err);
      return 4;
    }
  }

  function applyLockLevel(venues, requestedLevel) {
    const maxLevel = getMaxLevelForCurrentUser();
    const effectiveLevel = Math.min(requestedLevel, maxLevel);
    debugLog(`Requested level ${requestedLevel}, applying effective level ${effectiveLevel} (max allowed for user: ${maxLevel})`);

    venues.forEach((venue) => {
      sdk.DataModel.Venues.updateVenue({ venueId: venue.id, lockRank: effectiveLevel - 1 });
    });

    return effectiveLevel;
  }

  function buildToolbar(venue, categoryName, suggestedLevel) {
    const wrapper = document.createElement('div');
    wrapper.id = TOOLBAR_ID;
    wrapper.style.cssText = 'margin:4px 0 8px;font-size:12px;';

    const info = document.createElement('div');
    info.style.cssText = 'color:#555;margin-bottom:4px;';
    info.append(`wmeZA: ${categoryName} places should be locked to Level ${suggestedLevel} (`);
    const guideLink = document.createElement('a');
    guideLink.href = GUIDE_URL;
    guideLink.target = '_blank';
    guideLink.rel = 'noopener noreferrer';
    guideLink.textContent = 'SA guide';
    info.appendChild(guideLink);
    info.append(')');
    wrapper.appendChild(info);

    const applyButton = document.createElement('button');
    applyButton.type = 'button';
    applyButton.textContent = `Apply Level ${suggestedLevel} lock`;
    applyButton.style.cssText = 'font-size:12px;padding:3px 8px;cursor:pointer;';
    applyButton.addEventListener('click', () => {
      const effectiveLevel = applyLockLevel([venue], suggestedLevel);
      if (effectiveLevel < suggestedLevel) {
        info.style.color = '#b45f06';
        info.textContent = `Your editor rank only allows Level ${effectiveLevel} here — applied Level ${effectiveLevel} instead of ${suggestedLevel}.`;
      } else {
        info.style.color = '#2e7d32';
        info.textContent = `Applied Level ${effectiveLevel} lock.`;
      }
    });
    wrapper.appendChild(applyButton);

    return wrapper;
  }

  function findLockSectionRow(panel) {
    const byClass = panel.querySelector('.lock-edit');
    if (byClass) {
      debugLog('Found native lock section via .lock-edit selector.');
      return byClass;
    }

    const labelTexts = new Set(['lock', 'lock level', 'lock rank']);
    for (const el of panel.querySelectorAll('*')) {
      if (el.children.length > 0) continue; // only leaf/label-like elements
      const text = normalize(el.textContent);
      if (!labelTexts.has(text)) continue;

      let row = el;
      while (row.parentElement && row.parentElement !== panel && row.parentElement.children.length <= 1) {
        row = row.parentElement;
      }
      debugLog('Found native lock section row via label text fallback match:', row);
      return row;
    }

    debugLog('Could not find the native lock section - will fall back to top of panel.');
    return null;
  }

  function insertToolbar(venue, categoryName, suggestedLevel, attemptsLeft) {
    const panel = document.querySelector('#edit-panel');
    if (!panel) {
      if (attemptsLeft > 0) {
        setTimeout(() => insertToolbar(venue, categoryName, suggestedLevel, attemptsLeft - 1), 150);
      } else {
        console.warn('[wmeZA] Could not find the place edit panel to attach the lock level toolbar.');
      }
      return;
    }
    removeToolbar();

    const toolbar = buildToolbar(venue, categoryName, suggestedLevel);
    const lockRow = findLockSectionRow(panel);
    if (lockRow?.parentElement) {
      lockRow.parentElement.insertBefore(toolbar, lockRow);
      debugLog('Toolbar inserted just above the native lock section.');
    } else {
      panel.insertBefore(toolbar, panel.firstChild);
      debugLog('Toolbar inserted at top of #edit-panel (lock section not found).');
    }
  }

  function refreshToolbar() {
    removeToolbar();

    const venues = getSelectedVenues();
    if (venues.length !== 1) {
      debugLog(`Expected exactly 1 selected venue, got ${venues.length} - toolbar not shown.`);
      return;
    }
    if (!venuesAreAllInSouthAfrica(venues)) {
      debugLog('Selection is not in South Africa - toolbar not shown.');
      return;
    }

    const venue = venues[0];
    const categoryId = venue.categories?.[0];
    const categoryName = categoryNameById.get(categoryId);
    const suggestedLevel = suggestedLevelForCategory(categoryId);

    if (!categoryName || suggestedLevel == null) {
      debugLog(`No known suggested lock level for category "${categoryId}" - toolbar not shown.`);
      return;
    }

    const currentLevel = venue.lockRank + 1;
    if (currentLevel >= suggestedLevel) {
      debugLog(`Current lock level ${currentLevel} already >= suggested level ${suggestedLevel} - toolbar not shown.`);
      return;
    }

    insertToolbar(venue, categoryName, suggestedLevel, 10);
  }

  function init() {
    sdk = pageWindow.getWmeSdk({ scriptId: SCRIPT_ID, scriptName: SCRIPT_NAME });

    loadVenueCategories();
    registerOverlayLayers();

    sdk.Events.on({
      eventName: 'wme-layer-checkbox-toggled',
      eventHandler: handleOverlayCheckboxToggle
    });

    sdk.Events.on({ eventName: 'wme-map-move-end', eventHandler: refreshAllViewportLayers });
    sdk.Events.on({ eventName: 'wme-map-zoom-changed', eventHandler: refreshAllViewportLayers });

    sdk.Events.on({
      eventName: 'wme-feature-editor-opened',
      eventHandler: (event) => {
        debugLog('wme-feature-editor-opened ->', event);
        if (event?.featureType === 'venue') {
          refreshToolbar();
        } else {
          removeToolbar();
        }
      }
    });

    sdk.Events.on({
      eventName: 'wme-selection-changed',
      eventHandler: () => {
        const selection = sdk.Editing.getSelection();
        if (!selection || selection?.objectType !== 'venue') {
          removeToolbar();
        }
      }
    });
  }

  if (pageWindow.SDK_INITIALIZED) {
    pageWindow.SDK_INITIALIZED.then(init);
  } else {
    console.error('[wmeZA] SDK_INITIALIZED not found - the WME SDK is unavailable on this page.');
  }
})();
