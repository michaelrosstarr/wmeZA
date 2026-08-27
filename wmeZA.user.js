// ==UserScript==
// @name         wmeZA
// @namespace    https://github.com/michaelrosstarr/wmeZA
// @version      1.0.0
// @license      MIT
// @description  A Script specifically for the Waze Community in South Africa
// @author       michaelrosstarr
// @match        https://www.waze.com/editor*
// @match        https://www.waze.com/*/editor*
// @match        https://beta.waze.com/editor*
// @match        https://beta.waze.com/*/editor*
// @run-at       document-idle
// @grant        none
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
    sdk = window.getWmeSdk({ scriptId: SCRIPT_ID, scriptName: SCRIPT_NAME });

    loadVenueCategories();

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

  if (window.SDK_INITIALIZED) {
    window.SDK_INITIALIZED.then(init);
  } else {
    console.error('[wmeZA] window.SDK_INITIALIZED not found - the WME SDK is unavailable on this page.');
  }
})();
