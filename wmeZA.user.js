// ==UserScript==
// @name         wmeZA
// @namespace    https://github.com/michaelrosstarr/wmeZA
// @version      2026.10.17.45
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
// @updateURL    https://raw.githubusercontent.com/wmekit/wmeZA/main/wmeZA.user.js
// @downloadURL  https://raw.githubusercontent.com/wmekit/wmeZA/main/wmeZA.user.js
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
    'convention / event center': 1, 'convention center': 1, 'event center': 1,
    government: 4,
    library: 2,
    'city hall': 2,
    'organisation / association': 1, organisation: 1, association: 1,
    'organization or association': 1, organization: 1,
    'prison / correctional facility': 4, prison: 4,
    courthouse: 3,
    cemetery: 2,
    'fire dept': 3, 'fire department': 3,
    'police station': 3,
    military: 4,
    'hospital / medical care': 4, hospital: 4, 'medical care': 4,
    'post office': 2,
    'religious centre': 2, 'religious center': 2,
    kindergarten: 1, kindergarden: 1,
    'factory / industrial': 1, factory: 1, industrial: 1,
    'embassy / consulate': 3, embassy: 3, consulate: 3,
    'information point': 1,
    'emergency shelter': 1,
    'garage / automotive shop': 1, garage: 1, 'automotive shop': 1,
    'car wash': 1,
    'charging station': 3,
    'gas station': 4,
    'train station': 2,
    'bus station': 2,
    'subway station': 2,
    airport: 4,
    'toll gantry': 4,
    'taxi station': 1,
    'parking lot': 1,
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

  // Rough [minLon, minLat, maxLon, maxLat] of each municipality's data, so segment checks
  // only download a dataset when the segment is actually inside it.
  const COCT_COVERAGE = [18.30, -34.36, 19.00, -33.47];
  const ETHEKWINI_COVERAGE = [30.54, -30.30, 31.21, -29.50];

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
      sourceName: 'CoCT',
      coverage: COCT_COVERAGE,
      url: 'https://storage.wazesouth.africa/gis-layers/coct-streetnames.geojson',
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
      sourceName: 'CoCT',
      coverage: COCT_COVERAGE,
      url: 'https://storage.wazesouth.africa/gis-layers/coct-street-address.geojson',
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
    },
    {
      id: 'ethekwini-street-addresses',
      label: 'eThekwini Street Addresses',
      sourceName: 'eThekwini',
      coverage: ETHEKWINI_COVERAGE,
      url: 'https://storage.wazesouth.africa/gis-layers/ethekwini-street-address.geojson',
      minZoom: 19,
      styleContext: {
        getAddressLabel: ({ feature }) => feature?.properties?.label || ''
      },
      style: {
        pointRadius: 3,
        fillColor: '#1e88e5',
        fillOpacity: 0.8,
        strokeColor: '#1565c0',
        strokeWidth: 1,
        label: '${getAddressLabel}',
        labelAlign: 'cm',
        labelYOffset: -12,
        fontColor: '#1565c0',
        fontSize: '11px',
        fontWeight: 'bold',
        labelOutlineColor: '#ffffff',
        labelOutlineWidth: 3
      }
    }
  ];

  const overlayLayerState = new Map();

  // Layers checked against WME segments. Add an eThekwini/Joburg names layer id here once one exists.
  const STREET_NAME_LAYER_IDS = ['coct-streetnames'];
  const ADDRESS_LAYER_IDS = ['coct-street-addresses', 'ethekwini-street-addresses'];

  const SEGMENT_TOOLBAR_ID = 'wmeza-segment-toolbar';
  const SPEED_GUIDE_URL = 'https://wazesouth.africa/guides/roads/speed-limits.html';
  const NAMING_GUIDE_URL = 'https://wazesouth.africa/guides/roads/naming-rules.html';

  const SEGMENT_CHECKS_LAYER = {
    id: 'segment-checks',
    label: 'wmeZA Segment Checks',
    layerName: 'wmeza-segment-checks',
    minZoom: 17
  };
  const segmentChecksState = { enabled: false };

  const SEGMENT_CHECK_COLORS = {
    mismatch: '#e53935',
    missing: '#fb8c00',
    issue: '#8e24aa'
  };

  const GIS_NAME_MATCH_METERS = 15;
  const GIS_NAME_SEARCH_PAD_METERS = 20;
  const HOUSE_NUMBER_SEARCH_METERS = 40;
  const HOUSE_NUMBER_MAX_CANDIDATES = 200;
  const HOUSE_NUMBER_MIN_ZOOM = 17;
  // House-number buttons are hidden for now; set to true to bring them back.
  const HOUSE_NUMBERS_ENABLED = false;

  const ROAD_TYPE = {
    STREET: 1,
    PRIMARY_STREET: 2,
    FREEWAY: 3,
    RAMP: 4,
    MAJOR_HIGHWAY: 6,
    MINOR_HIGHWAY: 7,
    PRIVATE_ROAD: 17,
    PARKING_LOT_ROAD: 20,
    ALLEY: 22
  };

  const ROAD_TYPE_LABELS = {
    [ROAD_TYPE.STREET]: 'Street',
    [ROAD_TYPE.PRIMARY_STREET]: 'Primary Street',
    [ROAD_TYPE.FREEWAY]: 'Freeway',
    [ROAD_TYPE.RAMP]: 'Ramp',
    [ROAD_TYPE.MAJOR_HIGHWAY]: 'Major Highway',
    [ROAD_TYPE.MINOR_HIGHWAY]: 'Minor Highway',
    [ROAD_TYPE.PRIVATE_ROAD]: 'Private Road',
    [ROAD_TYPE.PARKING_LOT_ROAD]: 'Parking Lot Road'
  };

  // Sanity ranges (km/h), wider than the SA guide's "usual" values (Freeway 120, Major Hwy
  // 100-120, Minor Hwy 80-100, Primary 60-80, Street 60, Ramp 80) so that signed urban limits
  // don't get flagged. Anything outside these is very likely a typo.
  const EXPECTED_SPEED_BY_ROAD_TYPE = {
    [ROAD_TYPE.FREEWAY]: { min: 80, max: 120 },
    [ROAD_TYPE.MAJOR_HIGHWAY]: { min: 60, max: 120 },
    [ROAD_TYPE.MINOR_HIGHWAY]: { min: 60, max: 120 },
    [ROAD_TYPE.PRIMARY_STREET]: { min: 40, max: 100 },
    [ROAD_TYPE.STREET]: { min: 30, max: 80 },
    [ROAD_TYPE.RAMP]: { min: 40, max: 120 },
    [ROAD_TYPE.PRIVATE_ROAD]: { min: 5, max: 40 },
    [ROAD_TYPE.PARKING_LOT_ROAD]: { min: 5, max: 40 }
  };

  // The guide gives clear defaults for these, so a missing limit is worth a warning. On other
  // road types it says to leave the limit blank until it's confirmed, so it's only a note.
  const SPEED_LIMIT_EXPECTED_ROAD_TYPES = new Set([
    ROAD_TYPE.FREEWAY, ROAD_TYPE.MAJOR_HIGHWAY, ROAD_TYPE.MINOR_HIGHWAY, ROAD_TYPE.RAMP
  ]);

  // Lowest-to-highest order of the routable road types, for "route X needs at least type Y".
  const ROAD_TYPE_ORDER = [
    ROAD_TYPE.STREET, ROAD_TYPE.PRIMARY_STREET, ROAD_TYPE.MINOR_HIGHWAY, ROAD_TYPE.MAJOR_HIGHWAY, ROAD_TYPE.FREEWAY
  ];

  // Road types whose names are compared against municipal street names (and that can get GIS
  // house numbers). Freeways and ramps use route/exit naming ("N1 N", "Exit 402: N12 E"), which GIS street names don't follow.
  const GIS_NAME_CHECK_ROAD_TYPES = new Set([
    ROAD_TYPE.STREET, ROAD_TYPE.PRIMARY_STREET, ROAD_TYPE.MINOR_HIGHWAY, ROAD_TYPE.MAJOR_HIGHWAY,
    ROAD_TYPE.PRIVATE_ROAD, ROAD_TYPE.ALLEY
  ]);

  // A route on its own ("N1 N") or in brackets after a road name ("Main Reef Rd (R41 W)").
  // Loose on purpose so malformed variants ("N-1", "r 300") can be detected and corrected.
  const ROUTE_NAME_RE = /^([NRM])\s*-?\s*(\d{1,3})(?:\s+([NESW]))?$/i;

  const STREET_TYPES = new Set([
    'ROAD', 'RD', 'STREET', 'ST', 'AVENUE', 'AVE', 'DRIVE', 'DR', 'CRESCENT', 'CRES', 'CLOSE', 'CL',
    'LANE', 'LN', 'WAY', 'PLACE', 'PL', 'CIRCLE', 'CIR', 'HIGHWAY', 'HWY', 'BOULEVARD', 'BLVD',
    'SQUARE', 'SQ', 'TRACK', 'STRAAT', 'WEG', 'LAAN', 'RYLAAN'
  ]);

  const ADDRESS_LABEL_RE = /^(\d+[A-Z]?)\s+(.+)$/i;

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

    // No substring/fuzzy matching here: it gave wrong results (e.g. "parking lot"
    // contains "park" and was suggested Level 3). Unknown categories get no suggestion.
    debugLog(`No match found in GUIDE_LEVELS_BY_LABEL for "${name}" - no suggestion shown.`);
    return null;
  }

  // A venue with several categories (e.g. Gas Station + Convenience Store) should be locked
  // to the highest level any of its categories requires.
  function suggestionForVenue(venue) {
    let best = null;
    for (const categoryId of venue.categories || []) {
      const level = suggestedLevelForCategory(categoryId);
      if (level != null && (!best || level > best.level)) {
        best = { level, categoryName: categoryNameById.get(categoryId) };
      }
    }
    return best;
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

  // Spatial grid over each layer's cached features, so a pan only has to look at the
  // features in the cells under the view instead of scanning the whole dataset.
  const GRID_CELL_DEGREES = 0.01;
  const GRID_MAX_CELLS_PER_FEATURE = 400;

  function gridCellRange(bbox) {
    return [
      Math.floor(bbox[0] / GRID_CELL_DEGREES),
      Math.floor(bbox[1] / GRID_CELL_DEGREES),
      Math.floor(bbox[2] / GRID_CELL_DEGREES),
      Math.floor(bbox[3] / GRID_CELL_DEGREES)
    ];
  }

  function buildGridIndex(entries) {
    const cells = new Map();
    const oversized = [];
    for (const entry of entries) {
      const [x0, y0, x1, y1] = gridCellRange(entry.bbox);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > GRID_MAX_CELLS_PER_FEATURE) {
        oversized.push(entry);
        continue;
      }
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          const key = `${x},${y}`;
          const bucket = cells.get(key);
          if (bucket) bucket.push(entry);
          else cells.set(key, [entry]);
        }
      }
    }
    return { cells, oversized };
  }

  function queryGridIndex(state, extent) {
    const [x0, y0, x1, y1] = gridCellRange(extent);
    const cellCount = (x1 - x0 + 1) * (y1 - y0 + 1);

    // Zoomed far out: walking every cell in view would cost more than a plain scan.
    if (cellCount > state.grid.cells.size) {
      return state.rawFeatures.filter(({ bbox }) => bboxesIntersect(bbox, extent));
    }

    const candidates = new Set(state.grid.oversized);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const bucket = state.grid.cells.get(`${x},${y}`);
        if (bucket) bucket.forEach((entry) => candidates.add(entry));
      }
    }
    return [...candidates].filter(({ bbox }) => bboxesIntersect(bbox, extent));
  }

  // "Main Reef Rd (R41 W)" -> "MAIN REEF", "1A IXIA Avenue" street part -> "IXIA". Used to
  // compare WME names with GIS names, which store the street type separately (or not at all).
  function baseStreetName(name) {
    const words = String(name || '')
      .toUpperCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/[.,]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length > 1 && STREET_TYPES.has(words[words.length - 1])) words.pop();
    return words.join(' ');
  }

  function titleCase(text) {
    return String(text || '').toLowerCase().replace(/(^|[\s'-])(\S)/g, (m, sep, ch) => sep + ch.toUpperCase());
  }

  // Equirectangular projection around a reference latitude - plenty accurate at city scale.
  const METERS_PER_DEGREE_LAT = 110540;
  const METERS_PER_DEGREE_LON = 111320;

  function toLocalMeters([x, y], origin, cosLat) {
    return [(x - origin[0]) * METERS_PER_DEGREE_LON * cosLat, (y - origin[1]) * METERS_PER_DEGREE_LAT];
  }

  function pointToLineDistanceMeters(pt, lineCoords) {
    const cosLat = Math.cos((pt[1] * Math.PI) / 180);
    let best = Infinity;
    let prev = toLocalMeters(lineCoords[0], pt, cosLat);
    if (lineCoords.length === 1) return Math.hypot(prev[0], prev[1]);
    for (let i = 1; i < lineCoords.length; i++) {
      const next = toLocalMeters(lineCoords[i], pt, cosLat);
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const lengthSq = dx * dx + dy * dy;
      // pt is the origin, so project (0,0) onto the prev->next segment.
      const t = lengthSq ? Math.max(0, Math.min(1, -(prev[0] * dx + prev[1] * dy) / lengthSq)) : 0;
      const dist = Math.hypot(prev[0] + t * dx, prev[1] + t * dy);
      if (dist < best) best = dist;
      prev = next;
    }
    return best;
  }

  function pointAlongLine(coords, fraction) {
    const cosLat = Math.cos((coords[0][1] * Math.PI) / 180);
    const lengths = [];
    let total = 0;
    for (let i = 1; i < coords.length; i++) {
      const [dx, dy] = toLocalMeters(coords[i], coords[i - 1], cosLat);
      const length = Math.hypot(dx, dy);
      lengths.push(length);
      total += length;
    }
    let remaining = total * fraction;
    for (let i = 0; i < lengths.length; i++) {
      if (remaining <= lengths[i] || i === lengths.length - 1) {
        const t = lengths[i] ? Math.min(1, remaining / lengths[i]) : 0;
        const [x0, y0] = coords[i];
        const [x1, y1] = coords[i + 1];
        return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      }
      remaining -= lengths[i];
    }
    return coords[0];
  }

  function segmentSamplePoints(geometry) {
    return [0.25, 0.5, 0.75].map((fraction) => pointAlongLine(geometry.coordinates, fraction));
  }

  function padBBox(bbox, meters) {
    const midLat = (bbox[1] + bbox[3]) / 2;
    const dLat = meters / METERS_PER_DEGREE_LAT;
    const dLon = meters / (METERS_PER_DEGREE_LON * Math.cos((midLat * Math.PI) / 180));
    return [bbox[0] - dLon, bbox[1] - dLat, bbox[2] + dLon, bbox[3] + dLat];
  }

  // Only adds the features currently inside the map view to the layer (and only once zoomed
  // past layerConfig.minZoom), removing ones that scrolled out. Keeps a dataset with tens of
  // thousands of features from ever having more than a few hundred actually rendered.
  function refreshViewportLayer(layerConfig) {
    const state = overlayLayerState.get(layerConfig.id);
    if (!state.enabled || !state.rawFeatures) return;

    const layerName = overlayLayerName(layerConfig.id);

    if (sdk.Map.getZoomLevel() < (layerConfig.minZoom || 0)) {
      if (state.visibleFeatureIds.size > 0) {
        sdk.Map.removeAllFeaturesFromLayer({ layerName });
        state.visibleFeatureIds.clear();
      }
      return;
    }

    const extent = sdk.Map.getMapExtent();
    const nextVisible = queryGridIndex(state, extent);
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
    OVERLAY_LAYERS.forEach(refreshViewportLayer);
    refreshSegmentChecksLayer();
  }

  let viewportRefreshTimer = null;

  // Move-end and zoom-changed often fire together; coalesce them into one refresh.
  function scheduleViewportRefresh() {
    clearTimeout(viewportRefreshTimer);
    viewportRefreshTimer = setTimeout(refreshAllViewportLayers, 150);
  }

  // Loads (once) and caches a layer's features. Safe to call while a load is in progress or
  // with the layer switched off - nothing is drawn unless the layer is enabled.
  function loadViewportLayerData(layerConfig) {
    const state = overlayLayerState.get(layerConfig.id);
    if (state.rawFeatures) return Promise.resolve(state.rawFeatures);
    if (state.loadPromise) return state.loadPromise;

    state.loading = true;
    state.loadPromise = (async () => {
      try {
        const geoJson = await fetchGeoJson(layerConfig.url);
        const layerName = overlayLayerName(layerConfig.id);
        state.rawFeatures = toSdkFeatures(layerName, geoJson).map((feature) => ({
          feature,
          bbox: geometryBBox(feature.geometry)
        }));
        state.grid = buildGridIndex(state.rawFeatures);
        debugLog(`Cached ${state.rawFeatures.length} feature part(s) for viewport layer "${layerName}".`);
        refreshViewportLayer(layerConfig);
        return state.rawFeatures;
      } catch (err) {
        console.error(`[wmeZA] Failed to load overlay layer "${layerConfig.label}":`, err);
        if (state.enabled) {
          sdk.LayerSwitcher.setLayerCheckboxChecked({ name: layerConfig.label, isChecked: false });
          setOverlayLayerEnabled(layerConfig, false);
        }
        return null;
      } finally {
        state.loading = false;
        // Let a failed load be retried later.
        if (!state.rawFeatures) state.loadPromise = null;
      }
    })();
    return state.loadPromise;
  }

  function ensureLayerData(layerId) {
    const layerConfig = OVERLAY_LAYERS.find((layer) => layer.id === layerId);
    return layerConfig ? loadViewportLayerData(layerConfig) : Promise.resolve(null);
  }

  function setOverlayLayerEnabled(layerConfig, enabled) {
    const state = overlayLayerState.get(layerConfig.id);
    state.enabled = enabled;
    saveOverlayLayerEnabled(layerConfig.id, enabled);

    if (!enabled) {
      sdk.Map.removeAllFeaturesFromLayer({ layerName: overlayLayerName(layerConfig.id) });
      state.visibleFeatureIds.clear();
    } else if (state.rawFeatures) {
      refreshViewportLayer(layerConfig);
    } else {
      loadViewportLayerData(layerConfig);
    }
  }

  function handleOverlayCheckboxToggle(event) {
    if (event.name === SEGMENT_CHECKS_LAYER.label) {
      setSegmentChecksEnabled(event.checked);
      return;
    }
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
      // Layers stay visible throughout - what's shown is controlled by which
      // features are added/removed (viewport-clipped), not the layer's visibility flag.
      sdk.Map.setLayerVisibility({ layerName, visibility: true });
      overlayLayerState.set(layerConfig.id, {
        loaded: false,
        loading: false,
        enabled: false,
        rawFeatures: null,
        loadPromise: null,
        grid: null,
        visibleFeatureIds: new Set()
      });

      const enabledByDefault = isOverlayLayerEnabledByDefault(layerConfig.id);
      sdk.LayerSwitcher.addLayerCheckbox({ name: layerConfig.label, isChecked: enabledByDefault });
      if (enabledByDefault) setOverlayLayerEnabled(layerConfig, true);
    });
  }

  function layerConfigById(layerId) {
    return OVERLAY_LAYERS.find((layer) => layer.id === layerId);
  }

  // Of the given GIS layers, the ones whose municipality contains the bbox.
  function layersCovering(layerIds, bbox) {
    return layerIds.map(layerConfigById).filter((layer) => layer && bboxesIntersect(layer.coverage, bbox));
  }

  function isSegmentInSouthAfrica(segmentId) {
    try {
      return isSouthAfricaCountry(sdk.DataModel.Segments.getAddress({ segmentId })?.country);
    } catch (err) {
      debugLog(`Failed to read address of segment ${segmentId}`, err);
      return false;
    }
  }

  function streetNameById(streetId) {
    if (streetId == null) return null;
    const street = sdk.DataModel.Streets.getById({ streetId });
    return street && !street.isEmpty && street.name ? street.name : null;
  }

  function segmentStreetNames(segment) {
    return {
      primary: streetNameById(segment.primaryStreetId),
      alts: (segment.alternateStreetIds || []).map(streetNameById).filter(Boolean)
    };
  }

  // Finds the route in a WME name, e.g. "N1 N" or "Main Reef Rd (R41 W)" -> N1 / R41.
  function routeFromName(name) {
    const trimmed = String(name || '').trim();
    const bracketed = trimmed.match(/\(([^()]*)\)\s*$/);
    const token = (bracketed ? bracketed[1] : trimmed).trim();
    const match = token.match(ROUTE_NAME_RE);
    if (!match) return null;
    const prefix = match[1].toUpperCase();
    const number = match[2];
    const cardinal = match[3] ? match[3].toUpperCase() : '';
    const canonical = `${prefix}${number}${cardinal ? ` ${cardinal}` : ''}`;
    return { prefix, number, canonical, wellFormed: token === canonical, bracketed: !!bracketed, token };
  }

  // Lowest road type the SA guide allows for a route (see the Road Types guide page).
  function minRoadTypeForRoute(route) {
    if (route.prefix === 'N') return ROAD_TYPE.MAJOR_HIGHWAY;
    if (route.prefix === 'R') return route.number.length <= 2 ? ROAD_TYPE.MAJOR_HIGHWAY : ROAD_TYPE.MINOR_HIGHWAY;
    return ROAD_TYPE.PRIMARY_STREET;
  }

  // Speed limit and route naming issues for one segment.
  // Each issue is { severity: 'warn' | 'info', text, guideUrl }.
  function segmentIssues(segment, names) {
    const issues = [];
    const roadTypeLabel = ROAD_TYPE_LABELS[segment.roadType] || 'this road type';
    const expected = EXPECTED_SPEED_BY_ROAD_TYPE[segment.roadType];

    if (segment.isDrivable && expected) {
      const directions = [];
      if (segment.isTwoWay || segment.isAtoB) directions.push({ label: 'A→B', limit: segment.fwdSpeedLimit });
      if (segment.isTwoWay || segment.isBtoA) directions.push({ label: 'B→A', limit: segment.revSpeedLimit });

      const missing = directions.filter(({ limit }) => limit == null).map(({ label }) => label);
      if (missing.length) {
        issues.push({
          severity: SPEED_LIMIT_EXPECTED_ROAD_TYPES.has(segment.roadType) ? 'warn' : 'info',
          text: `Missing speed limit (${missing.join(', ')})`,
          guideUrl: SPEED_GUIDE_URL
        });
      }

      directions.forEach(({ label, limit }) => {
        if (limit == null) return;
        if (limit < expected.min || limit > expected.max) {
          issues.push({
            severity: 'warn',
            text: `Unusual speed limit ${limit} km/h (${label}) for a ${roadTypeLabel} — expected ${expected.min}–${expected.max}`,
            guideUrl: SPEED_GUIDE_URL
          });
        } else if (limit % 10 !== 0 && limit > 40) {
          issues.push({
            severity: 'warn',
            text: `Unusual speed limit ${limit} km/h (${label}) — SA limits are multiples of 10`,
            guideUrl: SPEED_GUIDE_URL
          });
        }
      });
    }

    const allNames = [names.primary, ...names.alts].filter(Boolean);
    const routes = allNames.map(routeFromName).filter(Boolean);

    if ((segment.roadType === ROAD_TYPE.FREEWAY || segment.roadType === ROAD_TYPE.MAJOR_HIGHWAY) && !routes.length) {
      issues.push({ severity: 'warn', text: `${roadTypeLabel} has no N/R/M route in its name`, guideUrl: NAMING_GUIDE_URL });
    }

    routes.forEach((route) => {
      if (!route.wellFormed) {
        issues.push({
          severity: 'warn',
          text: `Route "${route.token}" should be written "${route.canonical}"`,
          guideUrl: NAMING_GUIDE_URL
        });
      }
    });

    const roadTypeRank = ROAD_TYPE_ORDER.indexOf(segment.roadType);
    if (roadTypeRank !== -1) {
      const seen = new Set();
      routes.forEach((route) => {
        const routeId = `${route.prefix}${route.number}`;
        if (seen.has(routeId)) return;
        seen.add(routeId);
        const minType = minRoadTypeForRoute(route);
        if (roadTypeRank < ROAD_TYPE_ORDER.indexOf(minType)) {
          issues.push({
            severity: 'info',
            text: `${routeId} is usually at least a ${ROAD_TYPE_LABELS[minType]}, but this segment is a ${roadTypeLabel}`,
            guideUrl: NAMING_GUIDE_URL
          });
        }
      });
    }

    return issues;
  }

  // Majority GIS street name along the segment, from whichever loaded street-name layer
  // covers it. Returns { name, sourceName } or null if no GIS line runs along the segment.
  function findGisStreetForSegment(segment) {
    const bbox = padBBox(geometryBBox(segment.geometry), GIS_NAME_SEARCH_PAD_METERS);
    const samples = segmentSamplePoints(segment.geometry);

    for (const layerConfig of layersCovering(STREET_NAME_LAYER_IDS, bbox)) {
      const state = overlayLayerState.get(layerConfig.id);
      if (!state?.rawFeatures) continue;

      const candidates = queryGridIndex(state, bbox)
        .map(({ feature }) => feature)
        .filter((feature) => feature.geometry.type === 'LineString' && feature.properties.STR_NAME);
      if (!candidates.length) continue;

      const votes = new Map();
      for (const pt of samples) {
        let nearest = null;
        let nearestDist = GIS_NAME_MATCH_METERS;
        for (const feature of candidates) {
          const dist = pointToLineDistanceMeters(pt, feature.geometry.coordinates);
          if (dist <= nearestDist) {
            nearest = feature;
            nearestDist = dist;
          }
        }
        if (nearest) {
          const name = String(nearest.properties.STR_NAME).trim();
          votes.set(name, (votes.get(name) || 0) + 1);
        }
      }

      // Needs at least 2 of the 3 sample points, so a cross street near one end doesn't win.
      let best = null;
      votes.forEach((count, name) => {
        if (count >= 2 && (!best || count > best.count)) best = { name, count };
      });
      if (best) return { name: best.name, sourceName: layerConfig.sourceName };
    }
    return null;
  }

  // Compares a segment's WME names with the municipal GIS name. Status is one of
  // 'match' | 'mismatch' | 'missing' | 'no-data' | 'not-loaded' | 'skipped'.
  function gisNameCheck(segment, names) {
    if (!GIS_NAME_CHECK_ROAD_TYPES.has(segment.roadType)) return { status: 'skipped' };
    // A road named only by its route ("R44") has nothing to compare with a street name.
    if (names.primary && routeFromName(names.primary) && !routeFromName(names.primary).bracketed) {
      return { status: 'skipped' };
    }

    const covering = layersCovering(STREET_NAME_LAYER_IDS, geometryBBox(segment.geometry));
    if (!covering.length) return { status: 'skipped' };
    const unloaded = covering.filter((layer) => !overlayLayerState.get(layer.id)?.rawFeatures);
    if (unloaded.length === covering.length) return { status: 'not-loaded', layers: unloaded };

    const gis = findGisStreetForSegment(segment);
    if (!gis) return { status: 'no-data' };

    const gisBase = baseStreetName(gis.name);
    if (!names.primary) return { status: 'missing', gis };

    const wmeBases = [names.primary, ...names.alts].map(baseStreetName);
    return { status: wmeBases.includes(gisBase) ? 'match' : 'mismatch', gis };
  }

  function segmentCheckColor(segment) {
    const names = segmentStreetNames(segment);
    const nameResult = gisNameCheck(segment, names);
    if (nameResult.status === 'mismatch') return SEGMENT_CHECK_COLORS.mismatch;
    if (nameResult.status === 'missing') return SEGMENT_CHECK_COLORS.missing;
    if (segmentIssues(segment, names).some(({ severity }) => severity === 'warn')) return SEGMENT_CHECK_COLORS.issue;
    return null;
  }

  function refreshSegmentChecksLayer() {
    if (!segmentChecksState.enabled) return;
    const layerName = SEGMENT_CHECKS_LAYER.layerName;
    sdk.Map.removeAllFeaturesFromLayer({ layerName });
    if (sdk.Map.getZoomLevel() < SEGMENT_CHECKS_LAYER.minZoom) return;

    const extent = sdk.Map.getMapExtent();

    // The user opted in to these checks, so fetch street names for the area if needed.
    layersCovering(STREET_NAME_LAYER_IDS, extent)
      .filter((layer) => !overlayLayerState.get(layer.id).rawFeatures && !overlayLayerState.get(layer.id).loadPromise)
      .forEach((layer) => loadViewportLayerData(layer).then((data) => { if (data) scheduleViewportRefresh(); }));

    const features = [];
    sdk.DataModel.Segments.getAll().forEach((segment) => {
      if (!segment.geometry || !bboxesIntersect(geometryBBox(segment.geometry), extent)) return;
      if (!isSegmentInSouthAfrica(segment.id)) return;
      try {
        const color = segmentCheckColor(segment);
        if (!color) return;
        features.push({
          type: 'Feature',
          id: `wmeza-segment-check-${segment.id}`,
          geometry: segment.geometry,
          properties: { color }
        });
      } catch (err) {
        debugLog(`Segment check failed for segment ${segment.id}`, err);
      }
    });

    if (features.length) sdk.Map.addFeaturesToLayer({ layerName, features });
    debugLog(`Segment checks: highlighted ${features.length} segment(s).`);
  }

  function setSegmentChecksEnabled(enabled) {
    segmentChecksState.enabled = enabled;
    saveOverlayLayerEnabled(SEGMENT_CHECKS_LAYER.id, enabled);
    if (enabled) refreshSegmentChecksLayer();
    else sdk.Map.removeAllFeaturesFromLayer({ layerName: SEGMENT_CHECKS_LAYER.layerName });
  }

  function registerSegmentChecksLayer() {
    const layerName = SEGMENT_CHECKS_LAYER.layerName;
    sdk.Map.addLayer({
      layerName,
      styleContext: {
        getCheckColor: ({ feature }) => feature?.properties?.color || SEGMENT_CHECK_COLORS.issue
      },
      styleRules: [{
        style: {
          strokeColor: '${getCheckColor}',
          strokeWidth: 9,
          strokeOpacity: 0.5,
          strokeLinecap: 'round'
        }
      }],
      zIndexing: true
    });
    sdk.Map.setLayerVisibility({ layerName, visibility: true });

    const enabledByDefault = isOverlayLayerEnabledByDefault(SEGMENT_CHECKS_LAYER.id);
    sdk.LayerSwitcher.addLayerCheckbox({ name: SEGMENT_CHECKS_LAYER.label, isChecked: enabledByDefault });
    if (enabledByDefault) setSegmentChecksEnabled(true);
  }

  function parseAddressLabel(label) {
    const match = String(label || '').trim().match(ADDRESS_LABEL_RE);
    if (!match) return null;
    const street = baseStreetName(match[2]);
    // eThekwini has numeric placeholder streets ("90 74002 TRACK") - not real street names.
    if (!street || /^\d/.test(street)) return null;
    return { number: match[1].toUpperCase(), street };
  }

  // GIS address points for the segment's street that are closer to this segment than to any
  // other loaded segment with the same street name (so a long street split into several
  // segments doesn't get its numbers piled onto one of them).
  function houseNumberCandidates(segment, streetName, addressLayers) {
    const base = baseStreetName(streetName);
    const bbox = padBBox(geometryBBox(segment.geometry), HOUSE_NUMBER_SEARCH_METERS);

    const sameStreetSegments = sdk.DataModel.Segments.getAll().filter((other) =>
      other.id !== segment.id &&
      other.geometry &&
      bboxesIntersect(geometryBBox(other.geometry), padBBox(bbox, HOUSE_NUMBER_SEARCH_METERS)) &&
      baseStreetName(streetNameById(other.primaryStreetId)) === base);

    const byNumber = new Map();
    for (const layerConfig of addressLayers) {
      const state = overlayLayerState.get(layerConfig.id);
      if (!state?.rawFeatures) continue;
      for (const { feature } of queryGridIndex(state, bbox)) {
        if (feature.geometry.type !== 'Point') continue;
        const parsed = parseAddressLabel(feature.properties.label);
        if (!parsed || parsed.street !== base || byNumber.has(parsed.number)) continue;

        const point = feature.geometry.coordinates;
        const dist = pointToLineDistanceMeters(point, segment.geometry.coordinates);
        if (dist > HOUSE_NUMBER_SEARCH_METERS) continue;
        if (sameStreetSegments.some((other) => pointToLineDistanceMeters(point, other.geometry.coordinates) < dist)) continue;

        byNumber.set(parsed.number, { number: parsed.number, point, sourceName: layerConfig.sourceName });
      }
    }
    return [...byNumber.values()];
  }

  function removeToolbar(toolbarId = TOOLBAR_ID) {
    const existing = document.getElementById(toolbarId);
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

  // Applies each place's own suggested level (capped at the user's rank), never lowering
  // an existing lock. Returns the places that were updated and those that hit the rank cap.
  function applySuggestedLocks(suggestions) {
    const maxLevel = getMaxLevelForCurrentUser();
    let appliedCount = 0;
    let cappedCount = 0;

    suggestions.forEach(({ venue, level }) => {
      const effectiveLevel = Math.min(level, maxLevel);
      debugLog(`Venue ${venue.id}: requested level ${level}, effective ${effectiveLevel} (max allowed for user: ${maxLevel})`);
      if (effectiveLevel < level) cappedCount += 1;
      if (effectiveLevel <= venue.lockRank + 1) return;
      sdk.DataModel.Venues.updateVenue({ venueId: venue.id, lockRank: effectiveLevel - 1 });
      appliedCount += 1;
    });

    return { appliedCount, cappedCount, maxLevel };
  }

  function buildToolbar(suggestions, selectedCount) {
    const wrapper = document.createElement('div');
    wrapper.id = TOOLBAR_ID;
    wrapper.style.cssText = 'margin:4px 0 8px;font-size:12px;';

    const single = suggestions.length === 1 && selectedCount === 1;
    const { categoryName, level } = suggestions[0];

    const info = document.createElement('div');
    info.style.cssText = 'color:#555;margin-bottom:4px;';
    info.append(single
      ? `wmeZA: ${categoryName} places should be locked to Level ${level} (`
      : `wmeZA: ${suggestions.length} of ${selectedCount} selected places are below their suggested lock level (`);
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
    applyButton.textContent = single
      ? `Apply Level ${level} lock`
      : `Apply suggested locks to ${suggestions.length} places`;
    applyButton.style.cssText = 'font-size:12px;padding:3px 8px;cursor:pointer;';
    applyButton.addEventListener('click', () => {
      const { appliedCount, cappedCount, maxLevel } = applySuggestedLocks(suggestions);
      if (!appliedCount) {
        info.style.color = '#b45f06';
        info.textContent = `Your editor rank only allows locking up to Level ${maxLevel} — nothing to change.`;
      } else if (single && cappedCount) {
        info.style.color = '#b45f06';
        info.textContent = `Your editor rank only allows Level ${maxLevel} here — applied Level ${maxLevel} instead of ${level}.`;
      } else if (single) {
        info.style.color = '#2e7d32';
        info.textContent = `Applied Level ${level} lock.`;
      } else if (cappedCount) {
        info.style.color = '#b45f06';
        info.textContent = `Applied locks to ${appliedCount} place(s); ${cappedCount} were capped at Level ${maxLevel} by your editor rank.`;
      } else {
        info.style.color = '#2e7d32';
        info.textContent = `Applied suggested locks to ${appliedCount} place(s).`;
      }
      applyButton.disabled = true;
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

  // Attaches a toolbar element to #edit-panel (retrying while the panel renders), replacing any
  // previous toolbar with the same id. Placed above the native lock section when aboveLock is set
  // and that section can be found, otherwise at the top of the panel.
  function insertToolbar(toolbar, { aboveLock = true } = {}, attemptsLeft = 10) {
    const panel = document.querySelector('#edit-panel');
    if (!panel) {
      if (attemptsLeft > 0) {
        setTimeout(() => insertToolbar(toolbar, { aboveLock }, attemptsLeft - 1), 150);
      } else {
        console.warn(`[wmeZA] Could not find the edit panel to attach toolbar "${toolbar.id}".`);
      }
      return;
    }
    removeToolbar(toolbar.id);

    const lockRow = aboveLock ? findLockSectionRow(panel) : null;
    if (lockRow?.parentElement) {
      lockRow.parentElement.insertBefore(toolbar, lockRow);
      debugLog(`Toolbar "${toolbar.id}" inserted just above the native lock section.`);
    } else {
      panel.insertBefore(toolbar, panel.firstChild);
      debugLog(`Toolbar "${toolbar.id}" inserted at top of #edit-panel.`);
    }
  }

  function refreshToolbar() {
    removeToolbar();

    const venues = getSelectedVenues();
    if (!venues.length) {
      debugLog('No venues selected - toolbar not shown.');
      return;
    }

    const suggestions = venues
      .filter((venue) => venuesAreAllInSouthAfrica([venue]))
      .map((venue) => ({ venue, ...suggestionForVenue(venue) }))
      .filter(({ venue, level }) => {
        if (level == null) {
          debugLog(`Venue ${venue.id}: no known suggested lock level for its categories.`);
          return false;
        }
        const currentLevel = venue.lockRank + 1;
        if (currentLevel >= level) {
          debugLog(`Venue ${venue.id}: current lock level ${currentLevel} already >= suggested level ${level}.`);
          return false;
        }
        return true;
      });

    if (!suggestions.length) {
      debugLog('No selected SA venues are under-locked - toolbar not shown.');
      return;
    }

    insertToolbar(buildToolbar(suggestions, venues.length));
  }

  function getSelectedSegment() {
    const selection = sdk.Editing.getSelection();
    if (selection?.objectType !== 'segment' || selection.ids?.length !== 1) return null;
    return sdk.DataModel.Segments.getById({ segmentId: selection.ids[0] });
  }

  function toolbarLine(color) {
    const line = document.createElement('div');
    line.style.cssText = `color:${color};margin-bottom:4px;`;
    return line;
  }

  function toolbarButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.cssText = 'font-size:12px;padding:3px 8px;cursor:pointer;margin-left:4px;';
    button.addEventListener('click', onClick);
    return button;
  }

  function guideLink(url, text) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text;
    return link;
  }

  function sourceNamesOf(layers) {
    return [...new Set(layers.map((layer) => layer.sourceName))].join('/');
  }

  // Shows "Loading..." until the layers have loaded, then rebuilds the segment toolbar.
  function loadLayersThenRefresh(layers, line, button) {
    if (button) button.disabled = true;
    line.style.color = '#555';
    line.textContent = `Loading ${sourceNamesOf(layers)} GIS data…`;
    Promise.all(layers.map(loadViewportLayerData)).then((results) => {
      // Rebuilding after a failed load would just retry it, so stop with a message instead.
      if (results.some(Boolean)) {
        refreshSegmentToolbar();
      } else {
        line.style.color = '#c62828';
        line.textContent = `Could not load ${sourceNamesOf(layers)} GIS data — see the console.`;
      }
    });
  }

  function copyGisNameButton(gisName) {
    const text = titleCase(gisName);
    const button = toolbarButton('Copy', () => {
      navigator.clipboard.writeText(text).then(
        () => { button.textContent = 'Copied'; },
        () => { button.textContent = 'Copy failed'; }
      );
    });
    button.title = `Copy "${text}"`;
    return button;
  }

  function buildGisNameLine(names, nameResult) {
    const { status, gis } = nameResult;
    switch (status) {
      case 'match': {
        const line = toolbarLine('#2e7d32');
        line.textContent = `✓ ${gis.sourceName} GIS name "${gis.name}" matches WME "${names.primary}"`;
        return line;
      }
      case 'mismatch': {
        const line = toolbarLine('#c62828');
        line.append(`⚠ ${gis.sourceName} GIS: "${gis.name}" / WME: "${names.primary}"`);
        line.appendChild(copyGisNameButton(gis.name));
        return line;
      }
      case 'missing': {
        const line = toolbarLine('#b45f06');
        line.append(`⚠ No street name in WME — ${gis.sourceName} GIS has "${gis.name}"`);
        line.appendChild(copyGisNameButton(gis.name));
        return line;
      }
      case 'no-data': {
        const line = toolbarLine('#777');
        line.textContent = 'No GIS street name found along this segment.';
        return line;
      }
      case 'not-loaded': {
        const line = toolbarLine('#555');
        const loading = nameResult.layers.some((layer) => overlayLayerState.get(layer.id).loadPromise);
        // Already loading, or the Segment Checks layer is on (the user opted in to the download).
        if (loading || segmentChecksState.enabled) {
          loadLayersThenRefresh(nameResult.layers, line);
          return line;
        }
        line.append(`Compare the name with ${sourceNamesOf(nameResult.layers)} GIS street names:`);
        const button = toolbarButton('Load GIS names', () => loadLayersThenRefresh(nameResult.layers, line, button));
        button.title = 'Downloads the municipal street name data once per session';
        line.appendChild(button);
        return line;
      }
      default:
        return null;
    }
  }

  function buildIssuesBlock(issues) {
    if (!issues.length) return null;
    const list = document.createElement('ul');
    list.style.cssText = 'margin:0 0 4px;padding-left:18px;';
    issues.forEach(({ severity, text, guideUrl }) => {
      const item = document.createElement('li');
      item.style.color = severity === 'warn' ? '#6a1b9a' : '#555';
      item.append(`${severity === 'warn' ? '⚠' : 'ℹ'} ${text} (`);
      item.appendChild(guideLink(guideUrl, 'SA guide'));
      item.append(')');
      list.appendChild(item);
    });
    return list;
  }

  function addHouseNumbers(segment, candidates) {
    let added = 0;
    let failed = 0;
    candidates.forEach(({ number, point }) => {
      try {
        sdk.DataModel.HouseNumbers.addHouseNumber({
          number,
          point: { type: 'Point', coordinates: point },
          segmentId: segment.id
        });
        added += 1;
      } catch (err) {
        failed += 1;
        debugLog(`Failed to add house number ${number} to segment ${segment.id}`, err);
      }
    });
    return { added, failed };
  }

  function fillHouseNumberLine(line, segment, candidates, sourceName) {
    line.textContent = 'Checking existing house numbers…';
    sdk.DataModel.HouseNumbers.fetchHouseNumbers({ segmentIds: [segment.id] })
      .then((existing) => {
        const existingNumbers = new Set((existing || []).map((hn) => String(hn.number).toUpperCase()));
        const toAdd = candidates.filter(({ number }) => !existingNumbers.has(number));

        if (!toAdd.length) {
          line.style.color = '#2e7d32';
          line.textContent = `✓ All ${candidates.length} ${sourceName} GIS house numbers are already on this segment.`;
          return;
        }
        if (toAdd.length > HOUSE_NUMBER_MAX_CANDIDATES) {
          line.style.color = '#b45f06';
          line.textContent = `${toAdd.length} ${sourceName} GIS house numbers found — too many to add at once. Split the segment and select a shorter piece.`;
          return;
        }

        line.textContent = '';
        const button = toolbarButton(`Add ${toAdd.length} house number${toAdd.length === 1 ? '' : 's'} from ${sourceName} GIS`, () => {
          const { added, failed } = addHouseNumbers(segment, toAdd);
          if (!added) {
            line.style.color = '#c62828';
            line.textContent = 'WME refused the house numbers — check you can edit this segment.';
          } else if (failed) {
            line.style.color = '#b45f06';
            line.textContent = `Added ${added} house number(s); ${failed} could not be added.`;
          } else {
            line.style.color = '#2e7d32';
            line.textContent = `Added ${added} house number(s). Use WME undo to revert.`;
          }
          button.disabled = true;
        });
        button.style.marginLeft = '0';
        button.title = toAdd.map(({ number }) => number).join(', ');
        line.appendChild(button);
      })
      .catch((err) => {
        console.error('[wmeZA] Failed to fetch house numbers', err);
        line.style.color = '#c62828';
        line.textContent = 'Could not load the segment\'s existing house numbers.';
      });
  }

  function buildHouseNumberLine(segment, names) {
    if (!names.primary || !GIS_NAME_CHECK_ROAD_TYPES.has(segment.roadType)) return null;
    const addressLayers = layersCovering(ADDRESS_LAYER_IDS, geometryBBox(segment.geometry));
    if (!addressLayers.length) return null;

    const line = toolbarLine('#555');
    const sourceName = sourceNamesOf(addressLayers);

    if (sdk.Map.getZoomLevel() < HOUSE_NUMBER_MIN_ZOOM) {
      line.style.color = '#777';
      line.textContent = `Zoom in to ${HOUSE_NUMBER_MIN_ZOOM}+ to add ${sourceName} GIS house numbers.`;
      return line;
    }

    const unloaded = addressLayers.filter((layer) => !overlayLayerState.get(layer.id).rawFeatures);
    if (unloaded.length) {
      if (unloaded.some((layer) => overlayLayerState.get(layer.id).loadPromise)) {
        loadLayersThenRefresh(unloaded, line);
        return line;
      }
      line.append(`House numbers from ${sourceName} GIS:`);
      const button = toolbarButton('Find house numbers', () => loadLayersThenRefresh(unloaded, line, button));
      button.title = 'Downloads the municipal address data once per session';
      line.appendChild(button);
      return line;
    }

    const candidates = houseNumberCandidates(segment, names.primary, addressLayers);
    if (!candidates.length) {
      line.style.color = '#777';
      line.textContent = `No ${sourceName} GIS house numbers for "${names.primary}" near this segment.`;
      return line;
    }
    fillHouseNumberLine(line, segment, candidates, sourceName);
    return line;
  }

  function refreshSegmentToolbar() {
    removeToolbar(SEGMENT_TOOLBAR_ID);

    const segment = getSelectedSegment();
    if (!segment || !isSegmentInSouthAfrica(segment.id)) return;

    const names = segmentStreetNames(segment);
    const parts = [
      buildGisNameLine(names, gisNameCheck(segment, names)),
      buildIssuesBlock(segmentIssues(segment, names)),
      HOUSE_NUMBERS_ENABLED && buildHouseNumberLine(segment, names)
    ].filter(Boolean);
    if (!parts.length) return;

    const wrapper = document.createElement('div');
    wrapper.id = SEGMENT_TOOLBAR_ID;
    wrapper.style.cssText = 'margin:4px 0 8px;font-size:12px;';
    const title = document.createElement('div');
    title.style.cssText = 'font-weight:bold;color:#555;margin-bottom:4px;';
    title.textContent = 'wmeZA segment checks';
    wrapper.append(title, ...parts);

    insertToolbar(wrapper, { aboveLock: false });
  }

  function refreshToolbarsForSelection() {
    const objectType = sdk.Editing.getSelection()?.objectType;
    if (objectType === 'venue') refreshToolbar();
    else removeToolbar();
    if (objectType === 'segment') refreshSegmentToolbar();
    else removeToolbar(SEGMENT_TOOLBAR_ID);
  }

  function init() {
    sdk = pageWindow.getWmeSdk({ scriptId: SCRIPT_ID, scriptName: SCRIPT_NAME });

    loadVenueCategories();
    registerOverlayLayers();
    registerSegmentChecksLayer();

    sdk.Events.on({
      eventName: 'wme-layer-checkbox-toggled',
      eventHandler: handleOverlayCheckboxToggle
    });

    sdk.Events.on({ eventName: 'wme-map-move-end', eventHandler: scheduleViewportRefresh });
    sdk.Events.on({ eventName: 'wme-map-zoom-changed', eventHandler: scheduleViewportRefresh });
    // Segments arrive after move-end, and edits/undo change what the segment checks find.
    sdk.Events.on({ eventName: 'wme-map-data-loaded', eventHandler: scheduleViewportRefresh });
    sdk.Events.on({ eventName: 'wme-after-edit', eventHandler: scheduleViewportRefresh });
    sdk.Events.on({ eventName: 'wme-after-undo', eventHandler: scheduleViewportRefresh });

    sdk.Events.on({
      eventName: 'wme-feature-editor-opened',
      eventHandler: (event) => {
        debugLog('wme-feature-editor-opened ->', event);
        if (event?.featureType === 'venue' || event?.featureType === 'segment') {
          refreshToolbarsForSelection();
        } else {
          removeToolbar();
          removeToolbar(SEGMENT_TOOLBAR_ID);
        }
      }
    });

    // Shift-click adding/removing objects doesn't reopen the editor, so re-evaluate here.
    sdk.Events.on({ eventName: 'wme-selection-changed', eventHandler: refreshToolbarsForSelection });
  }

  if (pageWindow.SDK_INITIALIZED) {
    pageWindow.SDK_INITIALIZED.then(init);
  } else {
    console.error('[wmeZA] SDK_INITIALIZED not found - the WME SDK is unavailable on this page.');
  }
})();
