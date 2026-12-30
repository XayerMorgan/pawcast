/* ==========================================================================
   PAWCAST // METEOROLOGICAL & CANINE FIELD STATION ENGINE (REV 6.0)
   Includes:
   - Accessible Combobox Search + GPS Reverse Geocoding + Split City Chips
   - Multi-Dog Pack Roster, Cross-Pack Alerts, JSON Export/Import & Undo Toasts
   - Interactive 7-Day Forecast with Temp Range Bars & Day Detail Drawer
   - Interactive Undistorted 24-Hour SVG Chart + Synchronized Hour Inspector
   - Live RainViewer Doppler Radar with Timeline Scrubber, Step Controls & City Pin
   - Aeroallergen, Pollen Spectrum & US EPA AQI Bio-Monitor (Live vs Model badge)
   - 100% Consistent Imperial/Metric Formatting & Modal Keyboard Focus Trap
   - Procedural Web Audio API Weather Soundscape & Tactile Hardware Clicks
   ========================================================================== */

(function () {
  'use strict';

  const DEFAULT_DOGS = [
    {
      id: 'dog_max',
      name: 'Max',
      breed: '',
      size: 'medium',
      coat: 'double',
      snout: 'normal',
      allergy: 'normal',
      age: 'adult'
    },
    {
      id: 'dog_bella',
      name: 'Bella',
      breed: '',
      size: 'small',
      coat: 'short',
      snout: 'brachy',
      allergy: 'sensitive',
      age: 'adult'
    }
  ];

  const DEFAULT_LOCATION = {
    id: 'loc_nyc',
    label: '',
    name: 'New York',
    state: 'New York',
    country: 'United States',
    lat: 40.7128,
    lon: -74.0060
  };

  const DEFAULT_FAVORITES = [];

  const EMBEDDED_STATE_SCRIPT_ID = 'pawcast-embedded-state';
  let pristineDocumentHtml = null;

  function normalizeDog(d, idx = 0) {
    if (!d || typeof d.name !== 'string' || !d.name.trim()) return null;
    return {
      id: typeof d.id === 'string' && d.id ? d.id : `dog_${Date.now()}_${idx}`,
      name: d.name.trim().slice(0, 40),
      breed: typeof d.breed === 'string' ? d.breed.trim().slice(0, 80) : '',
      size: ['small', 'medium', 'large'].includes(d.size) ? d.size : 'medium',
      coat: ['short', 'double', 'hairless', 'dark'].includes(d.coat) ? d.coat : 'short',
      snout: ['normal', 'brachy'].includes(d.snout) ? d.snout : 'normal',
      allergy: ['normal', 'sensitive'].includes(d.allergy) ? d.allergy : 'normal',
      age: ['puppy', 'adult', 'senior'].includes(d.age) ? d.age : 'adult'
    };
  }

  function normalizeLocation(loc, idx = 0) {
    if (!loc || typeof loc.name !== 'string' || !loc.name.trim()) return null;
    const lat = Number(loc.lat);
    const lon = Number(loc.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return null;
    }
    return {
      id: typeof loc.id === 'string' && loc.id ? loc.id : `loc_${Date.now()}_${idx}`,
      label: typeof loc.label === 'string' ? loc.label.trim().slice(0, 32) : '',
      name: loc.name.trim().slice(0, 60),
      state: typeof loc.state === 'string' ? loc.state.trim().slice(0, 60) : '',
      country: typeof loc.country === 'string' ? loc.country.trim().slice(0, 60) : '',
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4))
    };
  }

  function getLocationDisplayName(loc) {
    if (!loc) return 'Unknown';
    return (loc.label && loc.label.trim()) ? loc.label.trim() : loc.name;
  }

  function isSameLocation(a, b) {
    if (!a || !b) return false;
    if (a.id && b.id && a.id === b.id) return true;
    return a.name === b.name && Math.abs((a.lat || 0) - (b.lat || 0)) < 0.05 && Math.abs((a.lon || 0) - (b.lon || 0)) < 0.05;
  }

  function readEmbeddedState() {
    try {
      const node = document.getElementById(EMBEDDED_STATE_SCRIPT_ID);
      if (!node || !node.textContent) return null;
      const parsed = JSON.parse(node.textContent.trim());
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function getStorageString(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function setStorageString(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {
      /* ignore restricted storage */
    }
  }

  function initDogsPack(embeddedDogs) {
    if (Array.isArray(embeddedDogs) && embeddedDogs.length > 0) {
      const cleaned = embeddedDogs.map((d, i) => normalizeDog(d, i)).filter(Boolean);
      if (cleaned.length > 0) {
        saveJSON('pawcast_dogs', cleaned);
        return cleaned;
      }
    }
    const savedPack = loadJSON('pawcast_dogs', null);
    if (Array.isArray(savedPack) && savedPack.length > 0) {
      const cleaned = savedPack.map((d, i) => normalizeDog(d, i)).filter(Boolean);
      if (cleaned.length > 0) return cleaned;
    }
    const legacySingle = loadJSON('pawcast_pet', null);
    if (legacySingle && legacySingle.name) {
      const migrated = [normalizeDog(legacySingle, 0)].filter(Boolean);
      if (migrated.length > 0) {
        saveJSON('pawcast_dogs', migrated);
        return migrated;
      }
    }
    saveJSON('pawcast_dogs', DEFAULT_DOGS);
    return DEFAULT_DOGS.map(d => ({ ...d }));
  }

  function initFavoritesList(embeddedFavorites) {
    if (Array.isArray(embeddedFavorites)) {
      const cleaned = embeddedFavorites.map((f, i) => normalizeLocation(f, i)).filter(Boolean);
      saveJSON('pawcast_favorites', cleaned);
      return cleaned;
    }
    const savedFavs = loadJSON('pawcast_favorites', null);
    if (Array.isArray(savedFavs)) {
      const cleaned = savedFavs.map((f, i) => normalizeLocation(f, i)).filter(Boolean);
      saveJSON('pawcast_favorites', cleaned);
      return cleaned;
    }
    saveJSON('pawcast_favorites', []);
    return [];
  }

  const embeddedState = readEmbeddedState();
  const localUpdatedAt = parseInt(getStorageString('pawcast_state_updated_at', '0'), 10) || 0;
  const embeddedSavedAt = embeddedState && Number(embeddedState.savedAt) > 0 ? Number(embeddedState.savedAt) : 0;
  const preferEmbedded = embeddedSavedAt > 0 && (localUpdatedAt === 0 || embeddedSavedAt > localUpdatedAt);

  if (preferEmbedded) {
    setStorageString('pawcast_state_updated_at', embeddedSavedAt);
    if (embeddedState.units === 'imperial' || embeddedState.units === 'metric') {
      setStorageString('pawcast_units', embeddedState.units);
    }
    if (embeddedState.source === 'openmeteo' || embeddedState.source === 'nws') {
      setStorageString('pawcast_source', embeddedState.source);
    }
    if (typeof embeddedState.refreshIntervalMins === 'number') {
      setStorageString('pawcast_refresh_interval', embeddedState.refreshIntervalMins);
    }
    if (embeddedState.activeDogId) {
      setStorageString('pawcast_active_dog_id', embeddedState.activeDogId);
    }
    if (embeddedState.location) {
      const normLoc = normalizeLocation(embeddedState.location, 0);
      if (normLoc) saveJSON('pawcast_location', normLoc);
    }
  }

  const initialDogs = initDogsPack(preferEmbedded ? embeddedState.dogs : null);
  const initialActiveId = (preferEmbedded && embeddedState.activeDogId) || getStorageString('pawcast_active_dog_id', initialDogs[0].id);
  const initialFavorites = initFavoritesList(preferEmbedded ? embeddedState.favorites : null);
  const savedLocationRaw = (preferEmbedded && embeddedState.location) || loadJSON('pawcast_location', null);
  const initialLocation = savedLocationRaw ? (normalizeLocation(savedLocationRaw, 0) || null) : null;

  let appState = {
    location: initialLocation,
    needsLocation: !initialLocation,
    units: getStorageString('pawcast_units', 'imperial'),
    source: getStorageString('pawcast_source', 'openmeteo'),
    dogs: initialDogs,
    activeDogId: initialDogs.some(d => d.id === initialActiveId) ? initialActiveId : initialDogs[0].id,
    favorites: initialFavorites,
    weather: null,
    airQuality: null,
    searchDebounce: null,
    searchResultsData: [],
    searchActiveIdx: -1,
    locLookupDebounce: null,
    locLookupResultsData: [],

    // Interactive Selection State
    selectedDayIdx: null,
    selectedHourIdx: 0,
    lastUpdatedAt: null,
    modalTriggerEl: null,
    locationModalTriggerEl: null,

    // Auto-Polling State
    refreshIntervalMins: parseInt(getStorageString('pawcast_refresh_interval', '10'), 10),
    nextRefreshTimestamp: Date.now() + (10 * 60 * 1000),
    countdownTimer: null,
    isRefreshing: false,

    // Doppler Radar Scope State
    radarMap: null,
    radarCityMarker: null,
    radarLayers: [],
    radarFrames: [],
    radarCurrentFrameIdx: 0,
    radarAnimTimer: null,
    isRadarPlaying: false,

    // Web Audio API Soundscape Engine State
    audioCtx: null,
    isAudioEnabled: false,
    ambientGain: null,
    activeNodes: [],
    birdChirpTimer: null
  };

  function getActiveDog() {
    return appState.dogs.find(d => d.id === appState.activeDogId) || appState.dogs[0];
  }

  const el = {
    stationLed: document.getElementById('station-led'),
    lastUpdatedTag: document.getElementById('last-updated-tag'),
    locationInput: document.getElementById('location-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    searchResults: document.getElementById('search-results'),
    geoBtn: document.getElementById('geo-btn'),
    unitF: document.getElementById('unit-f'),
    unitC: document.getElementById('unit-c'),
    headerRefreshBtn: document.getElementById('header-refresh-btn'),
    petProfileBtn: document.getElementById('pet-profile-btn'),
    profileBtnLabel: document.getElementById('profile-btn-label'),
    settingsToggleBtn: document.getElementById('settings-toggle-btn'),
    stationSettingsDrawer: document.getElementById('station-settings-drawer'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundBtnLabel: document.getElementById('sound-btn-label'),
    acousticStatusText: document.getElementById('acoustic-status-text'),

    // Weather Status & Error Banner
    weatherStatusBanner: document.getElementById('weather-status-banner'),
    weatherStatusText: document.getElementById('weather-status-text'),
    weatherRetryBtn: document.getElementById('weather-retry-btn'),

    // Multi-Dog Pack Roster Bar
    dogRosterChips: document.getElementById('dog-roster-chips'),
    addDogQuickBtn: document.getElementById('add-dog-quick-btn'),
    manageDogsBtn: document.getElementById('manage-dogs-btn'),
    weeklyPackTag: document.getElementById('weekly-pack-tag'),

    favoriteChips: document.getElementById('favorite-chips'),
    addFavoriteBtn: document.getElementById('add-favorite-btn'),
    manageLocationsBtn: document.getElementById('manage-locations-btn'),
    savePortableHtmlBtn: document.getElementById('save-portable-html-btn'),
    footerSaveHtmlBtn: document.getElementById('footer-save-html-btn'),
    activeSourceName: document.getElementById('active-source-name'),
    sourceSelect: document.getElementById('source-select'),
    nwsGovLink: document.getElementById('nws-gov-link'),

    // Auto-Polling
    autoRefreshSelect: document.getElementById('auto-refresh-select'),
    refreshNowBtn: document.getElementById('refresh-now-btn'),
    refreshCountdown: document.getElementById('refresh-countdown'),

    // Hero Field Station Window
    quickVerdictStrip: document.getElementById('quick-verdict-strip'),
    verdictKicker: document.getElementById('verdict-kicker'),
    verdictHeadline: document.getElementById('verdict-headline'),
    verdictPillAir: document.getElementById('verdict-pill-air'),
    verdictPillPavement: document.getElementById('verdict-pill-pavement'),
    verdictPillWindow: document.getElementById('verdict-pill-window'),
    copyWalkBriefBtn: document.getElementById('copy-walk-brief-btn'),
    verdictPackStrip: document.getElementById('verdict-pack-strip'),
    solarArcCard: document.getElementById('solar-arc-card'),
    solarArcStatus: document.getElementById('solar-arc-status'),
    solarArcGolden: document.getElementById('solar-arc-golden'),
    solarArcProgress: document.getElementById('solar-arc-progress'),
    solarSunDot: document.getElementById('solar-sun-dot'),
    solarRiseLbl: document.getElementById('solar-rise-lbl'),
    solarSetLbl: document.getElementById('solar-set-lbl'),
    coordDisplay: document.getElementById('coord-display'),
    cityName: document.getElementById('city-name'),
    cityRegion: document.getElementById('city-region'),
    currentDate: document.getElementById('current-date'),
    currentTemp: document.getElementById('current-temp'),
    heroFeelsInline: document.getElementById('hero-feels-inline'),
    tempHigh: document.getElementById('temp-high'),
    tempLow: document.getElementById('temp-low'),
    weatherConditionText: document.getElementById('weather-condition-text'),
    weatherMainEmoji: document.getElementById('weather-main-emoji'),
    heroRealtimeAllergyBar: document.getElementById('hero-realtime-allergy-bar'),
    heroAllergyPill: document.getElementById('hero-allergy-pill'),
    heroDominantPollen: document.getElementById('hero-dominant-pollen'),
    heroAqiPill: document.getElementById('hero-aqi-pill'),

    // Dual Precision Gauges
    boxPawSafety: document.getElementById('box-paw-safety'),
    pawStatusPill: document.getElementById('paw-status-pill'),
    pawStatusTitle: document.getElementById('paw-status-title'),
    pawThermalTrack: document.getElementById('paw-thermal-track'),
    pawThermalNeedle: document.getElementById('paw-thermal-needle'),
    scaleLblFreeze: document.getElementById('scale-lbl-freeze'),
    scaleLblIdeal: document.getElementById('scale-lbl-ideal'),
    scaleLblWarm: document.getElementById('scale-lbl-warm'),
    scaleLblHot: document.getElementById('scale-lbl-hot'),
    asphaltTempVal: document.getElementById('asphalt-temp-val'),
    grassTempVal: document.getElementById('grass-temp-val'),
    pawSafetyDesc: document.getElementById('paw-safety-desc'),
    walkChecklistRow: document.getElementById('walk-checklist-row'),
    walkDurationVerdict: document.getElementById('walk-duration-verdict'),
    packAdvisoryBanner: document.getElementById('pack-advisory-banner'),

    boxHeatSafety: document.getElementById('box-heat-safety'),
    heatStatusPill: document.getElementById('heat-status-pill'),
    heatStatusTitle: document.getElementById('heat-status-title'),
    feelsLikeVal: document.getElementById('feels-like-val'),
    humidityVal: document.getElementById('humidity-val'),
    heroWindVal: document.getElementById('hero-wind-val'),
    heroSunVal: document.getElementById('hero-sun-val'),
    heroVisVal: document.getElementById('hero-vis-val'),
    heroMoonVal: document.getElementById('hero-moon-val'),
    subjectCoatVal: document.getElementById('subject-coat-val'),
    heatSafetyDesc: document.getElementById('heat-safety-desc'),
    sensorsSummaryTag: document.getElementById('sensors-summary-tag'),

    // Top 7-Day Weekly Forecast Grid, Detail Drawer & Walk Windows
    dailyList: document.getElementById('daily-list'),
    dayDetailDrawer: document.getElementById('day-detail-drawer'),
    walkWindowsGrid: document.getElementById('walk-windows-grid'),

    // Live Radar Scope
    radarMapEl: document.getElementById('radar-map'),
    radarPrevBtn: document.getElementById('radar-prev-btn'),
    radarPlayBtn: document.getElementById('radar-play-btn'),
    radarPlayIcon: document.getElementById('radar-play-icon'),
    radarPlayText: document.getElementById('radar-play-text'),
    radarNextBtn: document.getElementById('radar-next-btn'),
    radarRecenterBtn: document.getElementById('radar-recenter-btn'),
    radarTimestamp: document.getElementById('radar-timestamp'),
    radarScrubber: document.getElementById('radar-scrubber'),
    radarFrameCounter: document.getElementById('radar-frame-counter'),

    // Hourly Horizon & Inspector
    hourlySvg: document.getElementById('hourly-svg'),
    hourlyScroller: document.getElementById('hourly-scroller'),
    hourlyScrollLeft: document.getElementById('hourly-scroll-left'),
    hourlyScrollRight: document.getElementById('hourly-scroll-right'),
    inspTime: document.getElementById('insp-time'),
    inspCond: document.getElementById('insp-cond'),
    inspAir: document.getElementById('insp-air'),
    inspFeels: document.getElementById('insp-feels'),
    inspPavement: document.getElementById('insp-pavement'),
    inspRain: document.getElementById('insp-rain'),
    inspWind: document.getElementById('insp-wind'),
    inspUv: document.getElementById('insp-uv'),

    // Aeroallergen & Air Quality Bio-Monitor
    allergyDataSourceTag: document.getElementById('allergy-data-source-tag'),
    aqiBadge: document.getElementById('aqi-badge'),
    allergyOverallBadge: document.getElementById('allergy-overall-badge'),
    pollenGrassVal: document.getElementById('pollen-grass-val'),
    pollenGrassBar: document.getElementById('pollen-grass-bar'),
    pollenTreeVal: document.getElementById('pollen-tree-val'),
    pollenTreeBar: document.getElementById('pollen-tree-bar'),
    pollenWeedVal: document.getElementById('pollen-weed-val'),
    pollenWeedBar: document.getElementById('pollen-weed-bar'),
    pollenMoldVal: document.getElementById('pollen-mold-val'),
    pollenMoldBar: document.getElementById('pollen-mold-bar'),
    allergyProtocolCard: document.getElementById('allergy-protocol-card'),
    aqiNumVal: document.getElementById('aqi-num-val'),
    pm25Val: document.getElementById('pm25-val'),
    pm10Val: document.getElementById('pm10-val'),
    ozoneVal: document.getElementById('ozone-val'),
    allergyVerdictTitle: document.getElementById('allergy-verdict-title'),
    allergyVerdictDesc: document.getElementById('allergy-verdict-desc'),
    symptomWatchRow: document.getElementById('symptom-watch-row'),
    allergenHelpToggleBtn: document.getElementById('allergen-help-toggle-btn'),
    allergenHelpBtnText: document.getElementById('allergen-help-btn-text'),
    allergenHelpDrawer: document.getElementById('allergen-help-drawer'),
    closeAllergenHelpBtn: document.getElementById('close-allergen-help-btn'),

    // Atmospheric Sensor Dials
    metricPop: document.getElementById('metric-pop'),
    barPop: document.getElementById('bar-pop'),
    metricPrecipSub: document.getElementById('metric-precip-sub'),
    metricWind: document.getElementById('metric-wind'),
    metricGustSub: document.getElementById('metric-gust-sub'),
    metricHumidity: document.getElementById('metric-humidity'),
    barHum: document.getElementById('bar-hum'),
    metricHumSub: document.getElementById('metric-hum-sub'),
    metricUv: document.getElementById('metric-uv'),
    barUv: document.getElementById('bar-uv'),
    metricUvSub: document.getElementById('metric-uv-sub'),
    metricDewpoint: document.getElementById('metric-dewpoint'),
    metricVisSub: document.getElementById('metric-vis-sub'),
    metricPressure: document.getElementById('metric-pressure'),
    metricBaroSub: document.getElementById('metric-baro-sub'),
    baroUnitLabel: document.getElementById('baro-unit-label'),

    // Aviation Meteorology / Local ATIS Panel
    atisFltcatPill: document.getElementById('atis-fltcat-pill'),
    atisInfoPill: document.getElementById('atis-info-pill'),
    atisSourceTag: document.getElementById('atis-source-tag'),
    atisStationTitle: document.getElementById('atis-station-title'),
    atisNearbyChips: document.getElementById('atis-nearby-chips'),
    atisSpeakBtn: document.getElementById('atis-speak-btn'),
    atisSpeakIcon: document.getElementById('atis-speak-icon'),
    atisSpeakLabel: document.getElementById('atis-speak-label'),
    atisLiveatcLink: document.getElementById('atis-liveatc-link'),
    atisLiveatcLabel: document.getElementById('atis-liveatc-label'),
    atisDatisBlock: document.getElementById('atis-datis-block'),
    atisDatisText: document.getElementById('atis-datis-text'),
    atisMetarText: document.getElementById('atis-metar-text'),
    atisDecodedStrip: document.getElementById('atis-decoded-strip'),
    atisDecWind: document.getElementById('atis-dec-wind'),
    atisDecVis: document.getElementById('atis-dec-vis'),
    atisDecSky: document.getElementById('atis-dec-sky'),
    atisDecAltim: document.getElementById('atis-dec-altim'),
    appVersionBadge: document.getElementById('app-version-badge'),
    footerVersionTag: document.getElementById('footer-version-tag'),
    nwsAlertsBanner: document.getElementById('nws-alerts-banner'),
    nwsAlertsToggle: document.getElementById('nws-alerts-toggle'),
    nwsAlertBadge: document.getElementById('nws-alert-badge'),
    nwsAlertHeadline: document.getElementById('nws-alert-headline'),
    nwsAlertMeta: document.getElementById('nws-alert-meta'),
    nwsAlertsDetails: document.getElementById('nws-alerts-details'),

    // Multi-Dog Calibration Modal
    petModal: document.getElementById('pet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelModalBtn: document.getElementById('cancel-modal-btn'),
    modalDogList: document.getElementById('modal-dog-list'),
    newDogModalBtn: document.getElementById('new-dog-modal-btn'),
    dogSensitivityPreview: document.getElementById('dog-sensitivity-preview'),
    deleteDogBtn: document.getElementById('delete-dog-btn'),
    modalSaveHtmlBtn: document.getElementById('modal-save-html-btn'),
    exportConfigBtn: document.getElementById('export-config-btn'),
    importConfigBtn: document.getElementById('import-config-btn'),
    importConfigFile: document.getElementById('import-config-file'),
    petProfileForm: document.getElementById('pet-profile-form'),
    dogIdInput: document.getElementById('dog-id'),
    dogNameInput: document.getElementById('dog-name'),
    dogBreedInput: document.getElementById('dog-breed'),
    dogSizeSelect: document.getElementById('dog-size'),
    dogCoatSelect: document.getElementById('dog-coat'),
    dogSnoutSelect: document.getElementById('dog-snout'),
    dogAllergySelect: document.getElementById('dog-allergy'),
    dogAgeSelect: document.getElementById('dog-age'),

    // Saved Locations Manager Modal (CRUD)
    locationModal: document.getElementById('location-modal'),
    closeLocationModalBtn: document.getElementById('close-location-modal-btn'),
    cancelLocationModalBtn: document.getElementById('cancel-location-modal-btn'),
    modalLocationList: document.getElementById('modal-location-list'),
    newLocationModalBtn: document.getElementById('new-location-modal-btn'),
    locLookupInput: document.getElementById('loc-lookup-input'),
    locLookupResults: document.getElementById('loc-lookup-results'),
    locUseGpsBtn: document.getElementById('loc-use-gps-btn'),
    locationProfileForm: document.getElementById('location-profile-form'),
    locIdInput: document.getElementById('loc-id'),
    locLabelInput: document.getElementById('loc-label'),
    locNameInput: document.getElementById('loc-name'),
    locStateInput: document.getElementById('loc-state'),
    locCountryInput: document.getElementById('loc-country'),
    locLatInput: document.getElementById('loc-lat'),
    locLonInput: document.getElementById('loc-lon'),
    locSetActiveCheckbox: document.getElementById('loc-set-active'),
    deleteLocationBtn: document.getElementById('delete-location-btn'),
    locSaveHtmlBtn: document.getElementById('loc-save-html-btn'),

    // Toasts
    toastContainer: document.getElementById('toast-container')
  };

  function capturePristineDocumentSnapshot() {
    if (!pristineDocumentHtml && document.documentElement) {
      pristineDocumentHtml = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    }
  }

  function buildPortableStatePayload(savedAtMs = Date.now()) {
    return {
      version: '7.0',
      savedAt: savedAtMs,
      dogs: appState.dogs,
      activeDogId: appState.activeDogId,
      favorites: appState.favorites,
      location: appState.location,
      units: appState.units,
      source: appState.source,
      refreshIntervalMins: appState.refreshIntervalMins
    };
  }

  function serializeStateForScriptTag(payload) {
    return JSON.stringify(payload).replace(/<\/script/gi, '<\\/script');
  }

  function syncEmbeddedStateTag(touchTimestamp = true) {
    const now = Date.now();
    if (touchTimestamp) {
      setStorageString('pawcast_state_updated_at', now);
    }
    const payload = buildPortableStatePayload(touchTimestamp ? now : (parseInt(getStorageString('pawcast_state_updated_at', '0'), 10) || now));
    const node = document.getElementById(EMBEDDED_STATE_SCRIPT_ID);
    if (node) {
      node.textContent = serializeStateForScriptTag(payload);
    }
    return payload;
  }

  async function handleSavePortableHtml() {
    playHardwareClick(900);
    const payload = syncEmbeddedStateTag(true);
    const safeJson = serializeStateForScriptTag(payload);

    let htmlDoc = pristineDocumentHtml || ('<!DOCTYPE html>\n' + document.documentElement.outerHTML);
    const scriptRegex = /(<script\s+id=["']pawcast-embedded-state["']\s+type=["']application\/json["']>)([\s\S]*?)(<\/script>)/i;
    if (scriptRegex.test(htmlDoc)) {
      htmlDoc = htmlDoc.replace(scriptRegex, `$1${safeJson}$3`);
    } else {
      htmlDoc = htmlDoc.replace(/<\/body>/i, `  <script id="${EMBEDDED_STATE_SCRIPT_ID}" type="application/json">${safeJson}</script>\n</body>`);
    }

    const suggestedName = 'pawcast-local.html';

    if (typeof window.showSaveFilePicker === 'function') {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName,
          types: [{ description: 'PawCast Portable HTML', accept: { 'text/html': ['.html', '.htm'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(htmlDoc);
        await writable.close();
        showToast(`Saved portable HTML with ${appState.dogs.length} dog(s) & ${appState.favorites.length} location(s).`, { type: 'success' });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // Fall back to standard download if picker fails or is blocked
      }
    }

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${suggestedName} with ${appState.dogs.length} dog(s) & ${appState.favorites.length} location(s).`, { type: 'success' });
  }

  function init() {
    capturePristineDocumentSnapshot();
    syncEmbeddedStateTag(false);
    setupEventListeners();
    setupFirstRunGate();
    initHashAndMenus();
    initQuickNavScrollSpy();
    updateUIPreferences();
    renderDogRosterChips();
    renderFavoriteChips();
    registerServiceWorker();
    if (!appState.location) {
      showFirstRunGate();
      return;
    }
    initLiveRadarMap();
    initAutoRefreshSystem();
    fetchWeatherData(appState.location);
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* optional PWA */ });
    }
  }

  function setBackgroundInert(isInert) {
    const chassis = document.querySelector('.station-chassis');
    if (chassis) {
      chassis.inert = Boolean(isInert);
    }
  }

  // ==========================================================================
  // TOAST NOTIFICATIONS (NON-BLOCKING + UNDO SUPPORT)
  // ==========================================================================
  function showToast(message, options = {}) {
    if (!el.toastContainer) return;
    const { type = 'info', undoLabel = null, onUndo = null, durationMs = 4500 } = options;

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toast.remove();
    };

    if (undoLabel && typeof onUndo === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = undoLabel;
      undoBtn.addEventListener('click', () => {
        playHardwareClick(780);
        onUndo();
        dismiss();
      });
      toast.appendChild(undoBtn);
    }

    el.toastContainer.appendChild(toast);
    setTimeout(dismiss, undoLabel ? Math.max(durationMs, 6500) : durationMs);
  }

  // ==========================================================================
  // QUICK NAV SCROLL SPY
  // ==========================================================================
  function initQuickNavScrollSpy() {
    const links = Array.from(document.querySelectorAll('.quick-nav-link'));
    if (!links.length) return;

    const items = links
      .map(link => ({ link, el: document.getElementById(link.dataset.section) }))
      .filter(item => item.el)
      .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1);
    if (!items.length) return;

    const setActive = (targetLink) => {
      links.forEach(l => l.classList.toggle('active', l === targetLink));
    };

    const updateActive = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      if (scrollY < 140) {
        setActive(items[0].link);
        return;
      }
      const nearBottom = (window.innerHeight + scrollY) >= (document.documentElement.scrollHeight - 40);
      if (nearBottom) {
        setActive(items[items.length - 1].link);
        return;
      }
      const triggerY = 140;
      let activeItem = items[0];
      for (const item of items) {
        const top = item.el.getBoundingClientRect().top;
        if (top <= triggerY) {
          activeItem = item;
        }
      }
      setActive(activeItem.link);
    };

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        updateActive();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    items.forEach(({ link }) => {
      link.addEventListener('click', () => setActive(link));
    });
    updateActive();
  }

  // ==========================================================================
  // EVENT LISTENERS
  // ==========================================================================
  function setupEventListeners() {
    // Accessible City Search Combobox
    el.locationInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      if (el.clearSearchBtn) {
        el.clearSearchBtn.classList.toggle('hidden', query.length === 0);
      }
      clearTimeout(appState.searchDebounce);
      if (query.length < 2) {
        closeSearchDropdown();
        return;
      }
      appState.searchDebounce = setTimeout(() => fetchGeocoding(query), 280);
    });

    el.locationInput.addEventListener('keydown', (e) => {
      const isOpen = !el.searchResults.classList.contains('hidden');
      const count = appState.searchResultsData.length;

      if (e.key === 'ArrowDown' && isOpen && count > 0) {
        e.preventDefault();
        appState.searchActiveIdx = (appState.searchActiveIdx + 1) % count;
        updateSearchActiveHighlight();
      } else if (e.key === 'ArrowUp' && isOpen && count > 0) {
        e.preventDefault();
        appState.searchActiveIdx = (appState.searchActiveIdx - 1 + count) % count;
        updateSearchActiveHighlight();
      } else if (e.key === 'Enter' && isOpen && count > 0) {
        e.preventDefault();
        const pickIdx = appState.searchActiveIdx >= 0 ? appState.searchActiveIdx : 0;
        selectSearchLocation(appState.searchResultsData[pickIdx]);
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        closeSearchDropdown();
      }
    });

    if (el.clearSearchBtn) {
      el.clearSearchBtn.addEventListener('click', () => {
        el.locationInput.value = '';
        el.clearSearchBtn.classList.add('hidden');
        closeSearchDropdown();
        el.locationInput.focus();
      });
    }

    el.geoBtn.addEventListener('click', () => {
      playHardwareClick(720);
      getUserGeolocation();
    });

    el.unitF.addEventListener('click', () => {
      playHardwareClick(640);
      setUnits('imperial');
    });

    el.unitC.addEventListener('click', () => {
      playHardwareClick(580);
      setUnits('metric');
    });

    if (el.headerRefreshBtn) {
      el.headerRefreshBtn.addEventListener('click', () => {
        playHardwareClick(820);
        triggerRefresh();
      });
    }

    if (el.settingsToggleBtn) {
      el.settingsToggleBtn.addEventListener('click', () => {
        playHardwareClick(640);
        toggleSettingsDrawer();
      });
    }

    if (el.weatherRetryBtn) {
      el.weatherRetryBtn.addEventListener('click', () => {
        playHardwareClick(760);
        fetchWeatherData(appState.location);
      });
    }

    if (el.soundToggleBtn) {
      el.soundToggleBtn.addEventListener('click', toggleWeatherAudio);
    }

    el.sourceSelect.value = appState.source;
    el.sourceSelect.addEventListener('change', (e) => {
      playHardwareClick(520);
      appState.source = e.target.value;
      setStorageString('pawcast_source', appState.source);
      syncEmbeddedStateTag();
      fetchWeatherData(appState.location);
    });

    el.addFavoriteBtn.addEventListener('click', () => {
      playHardwareClick(800);
      addCurrentLocationToFavorites();
    });

    if (el.manageLocationsBtn) {
      el.manageLocationsBtn.addEventListener('click', () => {
        playHardwareClick(680);
        openLocationModal(null, el.manageLocationsBtn);
      });
    }

    if (el.manageDogsBtn) {
      el.manageDogsBtn.addEventListener('click', () => {
        playHardwareClick(660);
        openPetModal(appState.activeDogId, el.manageDogsBtn);
      });
    }

    // Portable Local HTML Save Listeners
    [el.savePortableHtmlBtn, el.footerSaveHtmlBtn, el.modalSaveHtmlBtn, el.locSaveHtmlBtn].forEach(btn => {
      if (btn) {
        btn.addEventListener('click', handleSavePortableHtml);
      }
    });

    // Location Manager Modal Listeners
    if (el.closeLocationModalBtn) el.closeLocationModalBtn.addEventListener('click', closeLocationModal);
    if (el.cancelLocationModalBtn) el.cancelLocationModalBtn.addEventListener('click', closeLocationModal);
    if (el.newLocationModalBtn) {
      el.newLocationModalBtn.addEventListener('click', () => {
        playHardwareClick(780);
        populateLocationFormForNew();
      });
    }
    if (el.deleteLocationBtn) {
      el.deleteLocationBtn.addEventListener('click', handleDeleteLocationFromModal);
    }
    if (el.locationProfileForm) {
      el.locationProfileForm.addEventListener('submit', handleSaveLocation);
    }
    if (el.locationModal) {
      el.locationModal.addEventListener('click', (e) => {
        if (e.target === el.locationModal) closeLocationModal();
      });
    }
    if (el.locLookupInput) {
      el.locLookupInput.addEventListener('input', (e) => {
        const q = e.target.value.trim();
        clearTimeout(appState.locLookupDebounce);
        if (q.length < 2) {
          closeLocLookupDropdown();
          return;
        }
        appState.locLookupDebounce = setTimeout(() => fetchLocationLookup(q), 280);
      });
    }
    if (el.locUseGpsBtn) {
      el.locUseGpsBtn.addEventListener('click', () => {
        playHardwareClick(740);
        useGpsForLocationModal();
      });
    }

    // Multi-Dog Pack Listeners
    // Header dog button opens the switch menu; Manage dogs opens the profile dialog.

    if (el.addDogQuickBtn) {
      el.addDogQuickBtn.addEventListener('click', () => {
        playHardwareClick(780);
        openPetModal('NEW', el.addDogQuickBtn);
      });
    }

    if (el.newDogModalBtn) {
      el.newDogModalBtn.addEventListener('click', () => {
        playHardwareClick(780);
        populateFormForNewDog();
      });
    }

    if (el.deleteDogBtn) {
      el.deleteDogBtn.addEventListener('click', handleDeleteDog);
    }

    if (el.exportConfigBtn) {
      el.exportConfigBtn.addEventListener('click', handleExportConfiguration);
    }

    if (el.importConfigBtn && el.importConfigFile) {
      el.importConfigBtn.addEventListener('click', () => {
        playHardwareClick(700);
        el.importConfigFile.value = '';
        el.importConfigFile.click();
      });
      el.importConfigFile.addEventListener('change', handleImportConfiguration);
    }

    // Live Dog Sensitivity Preview inside Modal
    [el.dogSizeSelect, el.dogCoatSelect, el.dogSnoutSelect, el.dogAllergySelect, el.dogAgeSelect].forEach(sel => {
      if (sel) sel.addEventListener('change', updateModalSensitivityPreview);
    });

    el.closeModalBtn.addEventListener('click', closePetModal);
    el.cancelModalBtn.addEventListener('click', closePetModal);
    el.petProfileForm.addEventListener('submit', handleSavePetProfile);

    // Click backdrop outside dialog to close modal
    if (el.petModal) {
      el.petModal.addEventListener('click', (e) => {
        if (e.target === el.petModal) {
          closePetModal();
        }
      });
    }

    // Allergen & Particulate Help System Listeners
    if (el.allergenHelpToggleBtn) {
      el.allergenHelpToggleBtn.addEventListener('click', () => {
        playHardwareClick(680);
        toggleAllergenHelpDrawer();
      });
    }

    if (el.closeAllergenHelpBtn) {
      el.closeAllergenHelpBtn.addEventListener('click', () => {
        playHardwareClick(560);
        toggleAllergenHelpDrawer(false);
      });
    }

    if (el.verdictPillWindow) {
      el.verdictPillWindow.addEventListener('click', () => {
        playHardwareClick(680);
        if (typeof appState.bestWalkHourIdx === 'number' && appState.weather && appState.weather.hourly[appState.bestWalkHourIdx]) {
          selectHourIndex(appState.bestWalkHourIdx, true);
        } else {
          const strip = document.getElementById('walk-windows-grid');
          if (strip) strip.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

    if (el.copyWalkBriefBtn) {
      el.copyWalkBriefBtn.addEventListener('click', () => {
        playHardwareClick(760);
        handleCopyWalkBrief();
      });
    }

    document.querySelectorAll('.walk-dur-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.dataset.mins, 10) || 30;
        appState.walkDurationMins = mins;
        playHardwareClick(660);
        document.querySelectorAll('.walk-dur-btn').forEach(b => {
          const isAct = parseInt(b.dataset.mins, 10) === mins;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-checked', isAct ? 'true' : 'false');
        });
        if (appState.weather) {
          const today = appState.weather.daily[0] || {};
          renderWalkDurationOutlook(appState.weather.current, appState.weather.hourly, today.sunset, getActiveDog());
        }
      });
    });

    if (el.heroRealtimeAllergyBar) {
      el.heroRealtimeAllergyBar.addEventListener('click', () => {
        playHardwareClick(680);
        const panel = document.getElementById('allergy-monitor-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    document.querySelectorAll('.inline-help-trigger').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        playHardwareClick(740);
        openAndSpotlightAllergenDef(btn.dataset.helpTarget);
      });
    });

    document.querySelectorAll('.help-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        playHardwareClick(640);
        filterAllergenDefinitions(tab.dataset.helpFilter);
      });
    });

    // Hourly Strip Scroll Arrows
    if (el.hourlyScrollLeft && el.hourlyScroller) {
      el.hourlyScrollLeft.addEventListener('click', () => {
        el.hourlyScroller.scrollBy({ left: -320, behavior: 'smooth' });
      });
    }
    if (el.hourlyScrollRight && el.hourlyScroller) {
      el.hourlyScrollRight.addEventListener('click', () => {
        el.hourlyScroller.scrollBy({ left: 320, behavior: 'smooth' });
      });
    }

    // Radar Transport & Scrubber Controls
    el.radarPlayBtn.addEventListener('click', () => {
      playHardwareClick(760);
      toggleRadarAnimation();
    });

    if (el.radarPrevBtn) {
      el.radarPrevBtn.addEventListener('click', () => {
        playHardwareClick(620);
        stepRadarFrame(-1);
      });
    }

    if (el.radarNextBtn) {
      el.radarNextBtn.addEventListener('click', () => {
        playHardwareClick(680);
        stepRadarFrame(1);
      });
    }

    if (el.radarRecenterBtn) {
      el.radarRecenterBtn.addEventListener('click', () => {
        playHardwareClick(740);
        if (appState.location) updateRadarCenter(appState.location.lat, appState.location.lon, DEFAULT_RADAR_ZOOM);
      });
    }

    if (el.radarScrubber) {
      el.radarScrubber.addEventListener('input', (e) => {
        stopRadarAnimation();
        const idx = parseInt(e.target.value, 10);
        if (!isNaN(idx) && appState.radarFrames[idx]) {
          appState.radarCurrentFrameIdx = idx;
          showRadarFrame(idx);
        }
      });
    }

    if (el.atisSpeakBtn) {
      el.atisSpeakBtn.addEventListener('click', () => {
        playHardwareClick(700);
        toggleAtisSpeechReadout();
      });
    }

    if (el.nwsAlertsToggle && el.nwsAlertsDetails) {
      el.nwsAlertsToggle.addEventListener('click', () => {
        playHardwareClick(640);
        const willOpen = el.nwsAlertsDetails.classList.contains('hidden');
        el.nwsAlertsDetails.classList.toggle('hidden', !willOpen);
        el.nwsAlertsToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (el.nwsAlertMeta) {
          const count = appState._activeNwsAlerts ? appState._activeNwsAlerts.length : 1;
          el.nwsAlertMeta.textContent = willOpen
            ? 'Hide ▴'
            : (count > 1 ? `+${count - 1} more · Details ▾` : 'Details ▾');
        }
      });
    }

    // Global Keyboard Handlers (Escape & Modal Focus Trap)
    document.addEventListener('keydown', (e) => {
      const openModal = getActiveModalEl();
      if (e.key === 'Tab' && openModal) {
        trapModalFocus(e, openModal);
        return;
      }

      // Global Keyboard Power Shortcuts (ignored when typing or inside a modal)
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (!openModal && !isEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '/') {
          e.preventDefault();
          e.stopPropagation();
          if (el.locationInput) {
            // Defer focus one frame so the '/' keypress never lands inside the input
            window.requestAnimationFrame(() => {
              el.locationInput.focus();
              el.locationInput.select();
            });
          }
          return;
        }
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          playHardwareClick(740);
          loadWeatherForLocation(appState.location);
          return;
        }
        if (e.key === 'u' || e.key === 'U') {
          e.preventDefault();
          playHardwareClick(640);
          setUnits(appState.units === 'imperial' ? 'metric' : 'imperial');
          return;
        }
      }

      if (e.key === 'Escape') {
        // Dismiss any active hover/focus help popovers (WCAG 1.4.13)
        document.querySelectorAll('.help-popover').forEach(p => {
          p.classList.add('dismissed');
          setTimeout(() => p.classList.remove('dismissed'), 400);
        });

        if (el.locationModal && !el.locationModal.classList.contains('hidden')) {
          closeLocationModal();
        } else if (el.petModal && !el.petModal.classList.contains('hidden')) {
          closePetModal();
        } else if (el.allergenHelpDrawer && !el.allergenHelpDrawer.classList.contains('hidden')) {
          toggleAllergenHelpDrawer(false);
        } else if (el.stationSettingsDrawer && !el.stationSettingsDrawer.classList.contains('hidden')) {
          toggleSettingsDrawer(false);
        } else if (appState.selectedDayIdx !== null) {
          closeDayDetailDrawer();
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && appState.refreshIntervalMins > 0) {
        checkAndExecuteAutoRefresh();
      }
    });

    document.addEventListener('click', (e) => {
      if (!el.locationInput.contains(e.target) && !el.searchResults.contains(e.target)) {
        closeSearchDropdown();
      }
      if (el.locLookupInput && el.locLookupResults && !el.locLookupInput.contains(e.target) && !el.locLookupResults.contains(e.target)) {
        closeLocLookupDropdown();
      }
    });
  }

  function getActiveModalEl() {
    if (el.locationModal && !el.locationModal.classList.contains('hidden')) return el.locationModal;
    if (el.petModal && !el.petModal.classList.contains('hidden')) return el.petModal;
    return null;
  }

  function trapModalFocus(e, modalEl) {
    const targetModal = modalEl || el.petModal;
    if (!targetModal) return;
    const focusables = Array.from(
      targetModal.querySelectorAll('button:not([disabled]):not([style*="display: none"]), input:not([type="hidden"]):not(.sr-only):not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(node => node.offsetParent !== null);

    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function toggleSettingsDrawer(forceOpen) {
    if (!el.stationSettingsDrawer) return;
    const isHidden = el.stationSettingsDrawer.classList.contains('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isHidden;

    el.stationSettingsDrawer.classList.toggle('hidden', !shouldOpen);
    el.stationSettingsDrawer.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
    if (el.settingsToggleBtn) {
      el.settingsToggleBtn.classList.toggle('active', shouldOpen);
      el.settingsToggleBtn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    }
  }

  function toggleAllergenHelpDrawer(forceOpen) {
    if (!el.allergenHelpDrawer) return;
    const isCurrentlyHidden = el.allergenHelpDrawer.classList.contains('hidden');
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : isCurrentlyHidden;

    el.allergenHelpDrawer.classList.toggle('hidden', !shouldOpen);
    el.allergenHelpDrawer.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
    if (el.allergenHelpToggleBtn) {
      el.allergenHelpToggleBtn.classList.toggle('active', shouldOpen);
      el.allergenHelpToggleBtn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    }
    if (el.allergenHelpBtnText) {
      el.allergenHelpBtnText.textContent = shouldOpen ? 'Hide Guide' : 'Allergen Guide';
    }
    if (!shouldOpen) {
      document.querySelectorAll('.allergen-def-card').forEach(c => c.classList.remove('spotlight-card'));
    }
  }

  function filterAllergenDefinitions(category) {
    document.querySelectorAll('.help-tab').forEach(t => {
      const isSelected = t.dataset.helpFilter === category;
      t.classList.toggle('active', isSelected);
      t.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    document.querySelectorAll('.allergen-def-card').forEach(card => {
      card.classList.toggle('hidden-by-filter', !(category === 'all' || card.dataset.defCat === category));
    });
  }

  function openAndSpotlightAllergenDef(defKey) {
    toggleAllergenHelpDrawer(true);
    filterAllergenDefinitions('all');

    document.querySelectorAll('.allergen-def-card').forEach(card => {
      const isMatch = card.dataset.defId === defKey;
      card.classList.toggle('spotlight-card', isMatch);
      if (isMatch) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ==========================================================================
  // MULTI-DOG PACK ROSTER & CONFIGURATION MANAGEMENT (WITH IMPORT + UNDO)
  // ==========================================================================
  function renderDogRosterChips() {
    if (!el.dogRosterChips) return;
    el.dogRosterChips.innerHTML = '';

    appState.dogs.forEach(dog => {
      const isAct = dog.id === appState.activeDogId;
      const group = document.createElement('div');
      group.className = `dog-chip-group ${isAct ? 'active' : ''}`;

      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = 'dog-chip-select';
      selectBtn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      const breedNote = dog.breed ? `${dog.breed}, ` : '';
      selectBtn.title = `Switch active dog profile to ${dog.name} (${breedNote}${capitalize(dog.size)}, ${capitalize(dog.coat)} coat, ${dog.allergy === 'sensitive' ? 'Allergy-Sensitive' : 'Standard'})`;
      selectBtn.textContent = `🐾 ${dog.name}`;
      selectBtn.addEventListener('click', () => {
        playHardwareClick(700);
        setActiveDog(dog.id);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'chip-edit-btn';
      editBtn.setAttribute('aria-label', `Edit ${dog.name}'s profile`);
      editBtn.title = `Edit ${dog.name}`;
      editBtn.textContent = '✎';
      editBtn.addEventListener('click', () => {
        playHardwareClick(640);
        setActiveDog(dog.id);
        openPetModal(dog.id, editBtn);
      });

      group.appendChild(selectBtn);
      group.appendChild(editBtn);
      el.dogRosterChips.appendChild(group);
    });
  }

  function setActiveDog(dogId) {
    appState.activeDogId = dogId;
    setStorageString('pawcast_active_dog_id', dogId);
    syncEmbeddedStateTag();
    updateUIPreferences();
    renderDogRosterChips();
    if (appState.weather) {
      renderAllWeatherData(appState.weather);
    }
  }

  function renderModalDogList(editingId) {
    if (!el.modalDogList) return;
    el.modalDogList.innerHTML = '';

    appState.dogs.forEach(dog => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `dog-chip ${dog.id === editingId ? 'active' : ''}`;
      chip.textContent = `🐾 ${dog.name}`;
      chip.addEventListener('click', () => {
        playHardwareClick(660);
        setActiveDog(dog.id);
        populateFormWithDog(dog);
        renderModalDogList(dog.id);
      });
      el.modalDogList.appendChild(chip);
    });
  }

  function updateModalSensitivityPreview() {
    if (!el.dogSensitivityPreview) return;
    const size = el.dogSizeSelect.value;
    const coat = el.dogCoatSelect.value;
    const snout = el.dogSnoutSelect.value;
    const allergy = el.dogAllergySelect ? el.dogAllergySelect.value : 'normal';
    const age = el.dogAgeSelect.value;

    const notes = [];
    let heatPts = 0;
    if (snout === 'brachy') {
      heatPts += 5;
      notes.push('Flat-faced: stricter heat & AQI limits');
    }
    if (coat === 'double' || coat === 'dark') {
      heatPts += 3;
      notes.push(coat === 'double' ? 'Double coat: warms faster, tolerates cold better' : 'Dark coat: absorbs extra solar heat');
    }
    if (coat === 'hairless') {
      notes.push('Thin/hairless: high UV & cold sensitivity');
    }
    if (size === 'small') {
      heatPts += 2;
      notes.push('Small size: chills faster in cold weather');
    } else if (size === 'large') {
      heatPts += 2;
      notes.push('Large size: retains body heat in warm weather');
    }
    if (age === 'senior' || age === 'puppy') {
      heatPts += 2;
      notes.push(`${capitalize(age)}: extra heat/cold margin`);
    }
    if (allergy === 'sensitive') {
      notes.push('Allergy-sensitive: earlier pollen alerts & paw-wipe reminders');
    }

    const heatSummary = heatPts > 0 ? `+${heatPts}°F heat margin` : 'Standard heat margin';
    el.dogSensitivityPreview.textContent = notes.length
      ? `Profile calibration: ${heatSummary} · ${notes.join(' · ')}`
      : `Profile calibration: ${heatSummary} · Balanced outdoor walk thresholds.`;
  }

  function openPetModal(targetMode, triggerEl) {
    appState.modalTriggerEl = triggerEl || document.activeElement;
    if (targetMode === 'NEW') {
      populateFormForNewDog();
    } else {
      populateFormWithDog(getActiveDog());
    }
    el.petModal.classList.remove('hidden');
    el.petModal.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true);
    if (el.dogNameInput) el.dogNameInput.focus();
  }

  function populateFormWithDog(dog) {
    el.dogIdInput.value = dog.id;
    el.dogNameInput.value = dog.name;
    if (el.dogBreedInput) el.dogBreedInput.value = dog.breed || '';
    el.dogSizeSelect.value = dog.size || 'medium';
    el.dogCoatSelect.value = dog.coat || 'double';
    el.dogSnoutSelect.value = dog.snout || 'normal';
    if (el.dogAllergySelect) el.dogAllergySelect.value = dog.allergy || 'normal';
    el.dogAgeSelect.value = dog.age || 'adult';
    if (el.deleteDogBtn) {
      el.deleteDogBtn.style.display = 'inline-flex';
      const canDelete = appState.dogs.length > 1;
      el.deleteDogBtn.disabled = !canDelete;
      el.deleteDogBtn.title = canDelete
        ? `Remove ${dog.name} from saved dogs`
        : 'At least one dog profile is required';
    }
    renderModalDogList(dog.id);
    updateModalSensitivityPreview();
  }

  function populateFormForNewDog() {
    el.dogIdInput.value = '';
    el.dogNameInput.value = '';
    el.dogNameInput.placeholder = 'Enter new dog name (e.g. Cooper, Daisy)...';
    if (el.dogBreedInput) el.dogBreedInput.value = '';
    el.dogSizeSelect.value = 'medium';
    el.dogCoatSelect.value = 'short';
    el.dogSnoutSelect.value = 'normal';
    if (el.dogAllergySelect) el.dogAllergySelect.value = 'normal';
    el.dogAgeSelect.value = 'adult';
    if (el.deleteDogBtn) {
      el.deleteDogBtn.style.display = 'none';
      el.deleteDogBtn.disabled = false;
    }
    renderModalDogList('');
    updateModalSensitivityPreview();
    el.dogNameInput.focus();
  }

  function closePetModal() {
    el.petModal.classList.add('hidden');
    el.petModal.setAttribute('aria-hidden', 'true');
    if (!getActiveModalEl()) setBackgroundInert(false);
    const restoreTarget = appState.modalTriggerEl || el.petProfileBtn;
    if (restoreTarget && typeof restoreTarget.focus === 'function') {
      restoreTarget.focus();
    }
  }

  function handleSavePetProfile(e) {
    e.preventDefault();
    playHardwareClick(860);

    const existingId = el.dogIdInput.value;
    const nameVal = el.dogNameInput.value.trim() || 'My Dog';
    const updatedDog = {
      id: existingId || ('dog_' + Date.now()),
      name: nameVal.slice(0, 40),
      breed: el.dogBreedInput ? el.dogBreedInput.value.trim().slice(0, 80) : '',
      size: el.dogSizeSelect.value,
      coat: el.dogCoatSelect.value,
      snout: el.dogSnoutSelect.value,
      allergy: el.dogAllergySelect ? el.dogAllergySelect.value : 'normal',
      age: el.dogAgeSelect.value
    };

    const idx = appState.dogs.findIndex(d => d.id === existingId);
    const isNew = idx < 0;
    if (!isNew) {
      appState.dogs[idx] = updatedDog;
    } else {
      appState.dogs.push(updatedDog);
    }

    appState.activeDogId = updatedDog.id;
    saveJSON('pawcast_dogs', appState.dogs);
    setStorageString('pawcast_active_dog_id', appState.activeDogId);
    syncEmbeddedStateTag();

    updateUIPreferences();
    renderDogRosterChips();
    closePetModal();
    if (appState.weather) renderAllWeatherData(appState.weather);
    showToast(`${isNew ? 'Added' : 'Saved'} dog profile for ${updatedDog.name}.`, { type: 'success' });
  }

  function handleDeleteDog() {
    if (appState.dogs.length <= 1) return;
    const targetId = el.dogIdInput.value;
    if (!targetId) return;

    const dogIndex = appState.dogs.findIndex(d => d.id === targetId);
    if (dogIndex < 0) return;
    const removedDog = appState.dogs[dogIndex];
    const previousActiveId = appState.activeDogId;

    playHardwareClick(440);
    appState.dogs = appState.dogs.filter(d => d.id !== targetId);
    appState.activeDogId = appState.dogs[0].id;

    saveJSON('pawcast_dogs', appState.dogs);
    setStorageString('pawcast_active_dog_id', appState.activeDogId);
    syncEmbeddedStateTag();

    updateUIPreferences();
    renderDogRosterChips();
    populateFormWithDog(getActiveDog());
    closePetModal();
    if (appState.weather) renderAllWeatherData(appState.weather);

    showToast(`Removed ${removedDog.name} from saved dogs.`, {
      type: 'info',
      undoLabel: 'Undo',
      onUndo: () => {
        appState.dogs.splice(Math.min(dogIndex, appState.dogs.length), 0, removedDog);
        appState.activeDogId = previousActiveId;
        saveJSON('pawcast_dogs', appState.dogs);
        setStorageString('pawcast_active_dog_id', appState.activeDogId);
        syncEmbeddedStateTag();
        updateUIPreferences();
        renderDogRosterChips();
        if (!el.petModal.classList.contains('hidden')) {
          populateFormWithDog(removedDog);
        }
        if (appState.weather) renderAllWeatherData(appState.weather);
        showToast(`Restored ${removedDog.name}.`, { type: 'success' });
      }
    });
  }

  function handleExportConfiguration() {
    playHardwareClick(900);
    const configPayload = buildPortableStatePayload(Date.now());
    configPayload.exportedAt = new Date().toISOString();

    const blob = new Blob([JSON.stringify(configPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pawcast_pack_config_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded.', { type: 'success' });
  }

  function handleImportConfiguration(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.dogs) || parsed.dogs.length === 0) {
          throw new Error('No dog profiles found in backup file.');
        }

        const sanitizedDogs = parsed.dogs
          .map((d, idx) => normalizeDog(d, idx))
          .filter(Boolean);

        if (!sanitizedDogs.length) throw new Error('Invalid dog profile entries.');

        appState.dogs = sanitizedDogs;
        appState.activeDogId = sanitizedDogs.some(d => d.id === parsed.activeDogId)
          ? parsed.activeDogId
          : sanitizedDogs[0].id;
        saveJSON('pawcast_dogs', appState.dogs);
        setStorageString('pawcast_active_dog_id', appState.activeDogId);

        if (Array.isArray(parsed.favorites)) {
          appState.favorites = parsed.favorites.map((f, i) => normalizeLocation(f, i)).filter(Boolean);
          saveJSON('pawcast_favorites', appState.favorites);
        }

        if (parsed.units === 'imperial' || parsed.units === 'metric') {
          appState.units = parsed.units;
          setStorageString('pawcast_units', appState.units);
        }

        if (parsed.location) {
          const normLoc = normalizeLocation(parsed.location, 0);
          if (normLoc) {
            appState.location = normLoc;
            appState.needsLocation = false;
            hideFirstRunGate();
            saveJSON('pawcast_location', appState.location);
          }
        }

        syncEmbeddedStateTag();
        updateUIPreferences();
        renderDogRosterChips();
        renderFavoriteChips();
        populateFormWithDog(getActiveDog());
        fetchWeatherData(appState.location);
        showToast(`Restored ${appState.dogs.length} dog profile(s) and ${appState.favorites.length} saved location(s).`, { type: 'success' });
      } catch (err) {
        showToast(`Import failed: ${err.message || 'Invalid JSON backup file.'}`, { type: 'error' });
      }
    };
    reader.readAsText(file);
  }

  // ==========================================================================
  // PROCEDURAL WEB AUDIO API SOUNDSCAPE & TACTILE HARDWARE FEEDBACK
  // ==========================================================================
  function ensureAudioContext() {
    if (!appState.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        appState.audioCtx = new AudioContextClass();
      }
    }
    if (appState.audioCtx && appState.audioCtx.state === 'suspended') {
      appState.audioCtx.resume();
    }
  }

  function playHardwareClick(freq = 620) {
    if (!appState.isAudioEnabled) return;
    ensureAudioContext();
    const ctx = appState.audioCtx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.035);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  }

  function playRadarPing() {
    if (!appState.isAudioEnabled) return;
    ensureAudioContext();
    const ctx = appState.audioCtx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320, ctx.currentTime);

    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  }

  function toggleWeatherAudio() {
    ensureAudioContext();
    appState.isAudioEnabled = !appState.isAudioEnabled;

    if (appState.isAudioEnabled) {
      el.soundToggleBtn.classList.add('active');
      el.soundToggleBtn.setAttribute('aria-pressed', 'true');
      el.soundBtnLabel.textContent = 'Weather Audio: On';
      playHardwareClick(880);
      syncAmbientSoundscape();
    } else {
      el.soundToggleBtn.classList.remove('active');
      el.soundToggleBtn.setAttribute('aria-pressed', 'false');
      el.soundBtnLabel.textContent = 'Weather Audio: Off';
      stopAmbientSoundscape();
      if (el.acousticStatusText) {
        el.acousticStatusText.textContent = 'Live Station';
      }
    }
  }

  function stopAmbientSoundscape() {
    if (appState.birdChirpTimer) {
      clearInterval(appState.birdChirpTimer);
      appState.birdChirpTimer = null;
    }
    appState.activeNodes.forEach(node => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch (e) { /* ignore */ }
    });
    appState.activeNodes = [];
  }

  function syncAmbientSoundscape() {
    if (!appState.isAudioEnabled || !appState.weather) return;
    stopAmbientSoundscape();
    ensureAudioContext();
    const ctx = appState.audioCtx;
    if (!ctx) return;

    const cur = appState.weather.current;
    const code = cur.weatherCode;
    const isDay = cur.isDay;
    const windKmh = cur.windKmh || 8;

    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 2.5;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();
    const isRain = code >= 51 && code <= 99;

    if (isRain) {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(950, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);
      masterGain.gain.setValueAtTime(0.08, ctx.currentTime);
      if (el.acousticStatusText) el.acousticStatusText.textContent = 'Audio: Rain & Wind';
    } else {
      filter.type = 'lowpass';
      const cutoff = Math.min(600, 160 + windKmh * 10);
      filter.frequency.setValueAtTime(cutoff, ctx.currentTime);
      masterGain.gain.setValueAtTime(0.055, ctx.currentTime);
      if (el.acousticStatusText) {
        el.acousticStatusText.textContent = isDay ? 'Audio: Breeze & Birds' : 'Audio: Evening Crickets';
      }
    }

    noiseSource.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);
    noiseSource.start();
    appState.activeNodes.push(noiseSource, filter, masterGain);

    if (!isRain) {
      appState.birdChirpTimer = setInterval(() => {
        if (!appState.isAudioEnabled || document.hidden) return;
        if (isDay) triggerSongbirdNote(ctx);
        else triggerCricketPulse(ctx);
      }, isDay ? 3800 : 2400);
    }
  }

  function triggerSongbirdNote(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 2200 + Math.random() * 900;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  function triggerCricketPulse(ctx) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(4100, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.015, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // ==========================================================================
  // TIMESTAMP-BASED AUTO-POLLING SYSTEM
  // ==========================================================================
  function initAutoRefreshSystem() {
    if (el.autoRefreshSelect) {
      el.autoRefreshSelect.value = appState.refreshIntervalMins.toString();
      el.autoRefreshSelect.addEventListener('change', (e) => {
        playHardwareClick(600);
        appState.refreshIntervalMins = parseInt(e.target.value, 10);
        setStorageString('pawcast_refresh_interval', appState.refreshIntervalMins);
        syncEmbeddedStateTag();
        resetAutoRefreshTimer();
      });
    }

    if (el.refreshNowBtn) {
      el.refreshNowBtn.addEventListener('click', () => {
        playHardwareClick(820);
        triggerRefresh();
      });
    }

    resetAutoRefreshTimer();
  }

  function resetAutoRefreshTimer() {
    clearInterval(appState.countdownTimer);
    if (appState.refreshIntervalMins <= 0) {
      if (el.refreshCountdown) el.refreshCountdown.textContent = 'Paused';
      return;
    }

    appState.nextRefreshTimestamp = Date.now() + (appState.refreshIntervalMins * 60 * 1000);
    updateCountdownUI();
    appState.countdownTimer = setInterval(checkAndExecuteAutoRefresh, 1000);
  }

  function checkAndExecuteAutoRefresh() {
    if (appState.refreshIntervalMins <= 0 || appState.isRefreshing) return;
    if (appState.nextRefreshTimestamp - Date.now() <= 0) {
      triggerRefresh();
    } else {
      updateCountdownUI();
    }
  }

  function updateCountdownUI() {
    if (!el.refreshCountdown) return;
    if (appState.refreshIntervalMins <= 0) {
      el.refreshCountdown.textContent = 'Paused';
      return;
    }

    const remainingMs = Math.max(0, appState.nextRefreshTimestamp - Date.now());
    const totalSecs = Math.floor(remainingMs / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    el.refreshCountdown.textContent = `Next: ${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  async function triggerRefresh() {
    if (appState.isRefreshing) return;
    if (!appState.location) {
      showFirstRunGate();
      return;
    }
    appState.isRefreshing = true;

    [el.refreshNowBtn, el.headerRefreshBtn].forEach(btn => {
      if (btn) btn.classList.add('spinning');
    });

    if (el.refreshCountdown) el.refreshCountdown.textContent = 'Updating...';

    try {
      await fetchWeatherData(appState.location);
      await fetchRadarFrames();
    } catch (e) {
      console.warn('Weather refresh error:', e);
    } finally {
      appState.isRefreshing = false;
      [el.refreshNowBtn, el.headerRefreshBtn].forEach(btn => {
        if (btn) setTimeout(() => btn.classList.remove('spinning'), 350);
      });
      resetAutoRefreshTimer();
    }
  }

  // ==========================================================================
  // LIVE DOPPLER RADAR ENGINE (CLEAN LAYER LIFECYCLE + SCRUBBER + CITY PIN)
  // ==========================================================================
  const DEFAULT_RADAR_ZOOM = 7;
  const MIN_RADAR_ZOOM = 3;
  const MAX_RADAR_ZOOM = 7;

  function labelRadarCityPin() {
    if (!appState.radarCityMarker || !appState.location) return;
    const node = appState.radarCityMarker.getElement();
    if (!node) return;
    const name = getLocationDisplayName(appState.location);
    node.setAttribute('aria-label', `Selected city: ${name}`);
    node.setAttribute('role', 'img');
    node.setAttribute('title', `Selected city: ${name}`);
  }

  function initLiveRadarMap() {
    if (!window.L || !el.radarMapEl || !appState.location) return;
    if (appState.radarMap) return;

    appState.radarMap = L.map(el.radarMapEl, {
      center: [appState.location.lat, appState.location.lon],
      zoom: DEFAULT_RADAR_ZOOM,
      minZoom: MIN_RADAR_ZOOM,
      maxZoom: MAX_RADAR_ZOOM,
      zoomControl: true,
      attributionControl: false
    });

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: MAX_RADAR_ZOOM,
      minZoom: MIN_RADAR_ZOOM
    }).addTo(appState.radarMap);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: MAX_RADAR_ZOOM,
      minZoom: MIN_RADAR_ZOOM,
      opacity: 0.9
    }).addTo(appState.radarMap);

    const cityIcon = L.divIcon({
      className: 'radar-city-pin-wrapper',
      html: '<div class="radar-city-pin"></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    appState.radarCityMarker = L.marker([appState.location.lat, appState.location.lon], {
      icon: cityIcon,
      interactive: true,
      keyboard: true,
      title: `Selected city: ${getLocationDisplayName(appState.location)}`
    }).addTo(appState.radarMap);
    labelRadarCityPin();

    appState.radarMap.on('zoom zoomend', updateRadarZoomTracker);
    updateRadarZoomTracker();
    fetchRadarFrames();
  }

  function updateRadarZoomTracker() {
    const zoomEl = document.getElementById('radar-zoom-level');
    if (!zoomEl || !appState.radarMap) return;
    const z = appState.radarMap.getZoom();
    zoomEl.textContent = `Zoom ${z}`;
    zoomEl.title = `Current map zoom: ${z} (radar supports ${MIN_RADAR_ZOOM}–${MAX_RADAR_ZOOM}; default ${DEFAULT_RADAR_ZOOM})`;
    const zoomInBtn = el.radarMapEl ? el.radarMapEl.querySelector('.leaflet-control-zoom-in') : null;
    if (zoomInBtn) {
      zoomInBtn.title = z >= MAX_RADAR_ZOOM
        ? `Zoom ${MAX_RADAR_ZOOM} is the maximum RainViewer radar resolution`
        : 'Zoom in';
    }
  }

  function clearOldRadarLayers() {
    if (!appState.radarMap) return;
    appState.radarLayers.forEach(layer => {
      if (layer && appState.radarMap.hasLayer(layer)) {
        appState.radarMap.removeLayer(layer);
      }
    });
    appState.radarLayers = [];
  }

  async function fetchRadarFrames() {
    try {
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
      if (!res.ok) return;
      const data = await res.json();

      const frames = [];
      const pastCount = (data.radar && Array.isArray(data.radar.past)) ? data.radar.past.length : 0;
      if (data.radar && data.radar.past) {
        data.radar.past.forEach(f => frames.push({ ...f, isForecast: false }));
      }
      if (data.radar && data.radar.nowcast) {
        data.radar.nowcast.forEach(f => frames.push({ ...f, isForecast: true }));
      }

      stopRadarAnimation();
      clearOldRadarLayers();
      appState.radarFrames = frames;

      if (frames.length > 0) {
        // Default to most recent live radar frame (end of past) rather than future nowcast
        appState.radarCurrentFrameIdx = pastCount > 0 ? pastCount - 1 : frames.length - 1;
        if (el.radarScrubber) {
          el.radarScrubber.min = '0';
          el.radarScrubber.max = String(frames.length - 1);
          el.radarScrubber.value = String(appState.radarCurrentFrameIdx);
          el.radarScrubber.disabled = false;
        }
        showRadarFrame(appState.radarCurrentFrameIdx);
      }
    } catch (e) {
      console.warn('RainViewer Radar API error:', e);
      el.radarTimestamp.textContent = 'Radar Unavailable';
    }
  }

  function showRadarFrame(index) {
    if (!appState.radarMap || !appState.radarFrames[index]) return;
    const frame = appState.radarFrames[index];

    if (appState.radarLayers[index]) {
      appState.radarLayers.forEach((layer, i) => {
        if (layer) layer.setOpacity(i === index ? 0.85 : 0);
      });
    } else {
      const tileUrl = `https://tilecache.rainviewer.com${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
      const newLayer = L.tileLayer(tileUrl, {
        opacity: 0.85,
        tileSize: 256,
        minZoom: MIN_RADAR_ZOOM,
        maxZoom: MAX_RADAR_ZOOM
      });
      appState.radarLayers[index] = newLayer;
      newLayer.addTo(appState.radarMap);

      appState.radarLayers.forEach((layer, i) => {
        if (layer && i !== index) layer.setOpacity(0);
      });
    }

    const timeObj = new Date(frame.time * 1000);
    const tagPrefix = frame.isForecast ? 'Forecast' : 'Live Radar';
    el.radarTimestamp.textContent = `${tagPrefix} · ${timeObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;

    if (el.radarScrubber) el.radarScrubber.value = String(index);
    if (el.radarFrameCounter) {
      el.radarFrameCounter.textContent = `Frame ${index + 1}/${appState.radarFrames.length}`;
    }
  }

  function stepRadarFrame(delta) {
    if (!appState.radarFrames.length) return;
    stopRadarAnimation();
    const len = appState.radarFrames.length;
    appState.radarCurrentFrameIdx = (appState.radarCurrentFrameIdx + delta + len) % len;
    showRadarFrame(appState.radarCurrentFrameIdx);
  }

  function toggleRadarAnimation() {
    if (appState.isRadarPlaying) stopRadarAnimation();
    else startRadarAnimation();
  }

  function startRadarAnimation() {
    if (appState.radarFrames.length === 0) return;
    appState.isRadarPlaying = true;
    el.radarPlayIcon.textContent = '⏸';
    el.radarPlayText.textContent = 'Pause Radar';
    el.radarPlayBtn.setAttribute('aria-pressed', 'true');

    appState.radarAnimTimer = setInterval(() => {
      appState.radarCurrentFrameIdx = (appState.radarCurrentFrameIdx + 1) % appState.radarFrames.length;
      showRadarFrame(appState.radarCurrentFrameIdx);
      playRadarPing();
    }, 850);
  }

  function stopRadarAnimation() {
    appState.isRadarPlaying = false;
    clearInterval(appState.radarAnimTimer);
    el.radarPlayIcon.textContent = '▶';
    el.radarPlayText.textContent = 'Play Radar';
    el.radarPlayBtn.setAttribute('aria-pressed', 'false');
  }

  function updateRadarCenter(lat, lon, explicitZoom) {
    if (appState.radarMap) {
      const zoom = typeof explicitZoom === 'number'
        ? explicitZoom
        : Math.min(Math.max(appState.radarMap.getZoom() || DEFAULT_RADAR_ZOOM, MIN_RADAR_ZOOM), MAX_RADAR_ZOOM);
      appState.radarMap.setView([lat, lon], zoom);
      if (appState.radarCityMarker) {
        appState.radarCityMarker.setLatLng([lat, lon]);
        labelRadarCityPin();
      }
      updateRadarZoomTracker();
    }
  }

  // ==========================================================================
  // TELEMETRY ACQUISITION (OPEN-METEO, CAMS AIR QUALITY & NOAA NWS)
  // ==========================================================================
  function setStationSyncState(state) {
    if (!el.stationLed) return;
    el.stationLed.classList.remove('active', 'syncing', 'error');
    el.stationLed.classList.add(state);
    document.body.classList.toggle('is-loading', state === 'syncing');
  }

  async function fetchWeatherData(loc) {
    if (!loc) {
      showFirstRunGate();
      return;
    }
    setStationSyncState('syncing');
    const displayTitle = getLocationDisplayName(loc);
    el.cityName.textContent = displayTitle;
    if (el.cityRegion) {
      const regionParts = [];
      if (loc.label && loc.label.trim() && loc.label.trim() !== loc.name) {
        regionParts.push(loc.name);
      }
      if (loc.state) regionParts.push(loc.state);
      if (loc.country) regionParts.push(loc.country);
      el.cityRegion.textContent = regionParts.join(', ');
    }
    el.currentDate.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'short', day: 'numeric'
    });

    if (el.weatherStatusBanner && !appState.weather) {
      el.weatherStatusBanner.classList.remove('hidden', 'error');
      if (el.weatherStatusText) el.weatherStatusText.textContent = `Loading forecast for ${loc.name}...`;
      if (el.weatherRetryBtn) el.weatherRetryBtn.classList.add('hidden');
    }

    if (el.coordDisplay) {
      const latDir = loc.lat >= 0 ? 'N' : 'S';
      const lonDir = loc.lon >= 0 ? 'E' : 'W';
      el.coordDisplay.textContent = `${Math.abs(loc.lat).toFixed(2)}°${latDir}, ${Math.abs(loc.lon).toFixed(2)}°${lonDir}`;
    }

    if (el.nwsGovLink) {
      const govUrl = `https://forecast.weather.gov/MapClick.php?lat=${loc.lat.toFixed(4)}&lon=${loc.lon.toFixed(4)}`;
      el.nwsGovLink.href = govUrl;
      el.nwsGovLink.title = `Open official Weather.gov forecast for ${loc.name}`;
    }

    updateRadarCenter(loc.lat, loc.lon);
    loadAviationAtis(loc);
    loadNwsActiveAlerts(loc);

    // Abort any superseded in-flight weather request & guard against out-of-order responses
    if (appState._weatherAbortController) {
      try { appState._weatherAbortController.abort(); } catch (_) { /* ignore */ }
    }
    const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    appState._weatherAbortController = abortCtrl;
    const signal = abortCtrl ? abortCtrl.signal : undefined;
    const reqId = (appState._weatherReqSeq = (appState._weatherReqSeq || 0) + 1);

    try {
      let data = null;
      let omError = null;
      const aqPromise = fetchAirQualityData(loc.lat, loc.lon, signal);
      const omPromise = fetchOpenMeteoData(loc.lat, loc.lon, signal).catch((e) => {
        omError = e;
        return null;
      });
      const isLikelyUS = loc.country === 'United States' ||
        (loc.lat >= 24 && loc.lat <= 50 && loc.lon >= -125 && loc.lon <= -66);

      if (appState.source === 'nws' && isLikelyUS) {
        const [nwsData, omData] = await Promise.all([
          fetchNWSData(loc.lat, loc.lon, signal),
          omPromise
        ]);
        if (reqId !== appState._weatherReqSeq) return;
        if (nwsData) {
          if (omData) {
            if (nwsData.daily.length < 7) {
              const existingDates = new Set(nwsData.daily.map(d => d.isoDate || d.date.toDateString()));
              omData.daily.forEach(omDay => {
                const key = omDay.isoDate || omDay.date.toDateString();
                if (nwsData.daily.length < 7 && !existingDates.has(key)) {
                  nwsData.daily.push(omDay);
                }
              });
            }
            nwsData.daily = nwsData.daily.slice(0, 7).map((d, idx) => ({
              ...d,
              sunrise: d.sunrise || (omData.daily[idx] && omData.daily[idx].sunrise) || null,
              sunset: d.sunset || (omData.daily[idx] && omData.daily[idx].sunset) || null,
              precipSumMm: typeof d.precipSumMm === 'number' ? d.precipSumMm : (omData.daily[idx] ? omData.daily[idx].precipSumMm : 0),
              maxWindKmh: d.maxWindKmh || (omData.daily[idx] ? omData.daily[idx].maxWindKmh : 12)
            }));
            nwsData.current.gustKmh = nwsData.current.gustKmh || omData.current.gustKmh;
            nwsData.current.visibilityM = nwsData.current.visibilityM || omData.current.visibilityM;
            nwsData.current.precipMm = omData.current.precipMm || 0;
          }
          data = nwsData;
          el.activeSourceName.textContent = 'NOAA / NWS + Open-Meteo AQI + RainViewer';
        }
      }

      if (!data) {
        data = await omPromise;
        if (reqId !== appState._weatherReqSeq) return;
        if (data) {
          el.activeSourceName.textContent = 'Open-Meteo + CAMS Air Quality + RainViewer';
        } else if (isLikelyUS) {
          // Automatic fallback to NOAA NWS when Open-Meteo is rate-limited (429) or unreachable
          const nwsFallback = await fetchNWSData(loc.lat, loc.lon, signal);
          if (reqId !== appState._weatherReqSeq) return;
          if (nwsFallback) {
            data = nwsFallback;
            el.activeSourceName.textContent = 'NOAA / NWS (Auto-Fallback) + RainViewer';
          }
        }
      }

      if (reqId !== appState._weatherReqSeq) return;
      if (!data) {
        const err = omError || new Error('All weather sources failed');
        throw err;
      }

      const aqData = await aqPromise;
      if (reqId !== appState._weatherReqSeq) return;

      appState.airQuality = aqData;
      appState.weather = data;
      appState.selectedHourIdx = 0;
      appState.lastUpdatedAt = new Date();
      setStationSyncState('active');

      // Persist last-known good reading for offline resilience (6-hour window)
      saveWeatherCache(loc, data, aqData);

      if (el.lastUpdatedTag) {
        el.lastUpdatedTag.textContent = `Updated ${appState.lastUpdatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
      }

      if (el.weatherStatusBanner) {
        el.weatherStatusBanner.classList.add('hidden');
        el.weatherStatusBanner.classList.remove('error');
      }

      renderAllWeatherData(data);
      if (appState.isAudioEnabled) {
        syncAmbientSoundscape();
      }
    } catch (err) {
      if (reqId !== appState._weatherReqSeq || (err && err.name === 'AbortError')) return;
      console.error('Weather fetch error:', err);
      const cached = loadWeatherCache(loc);
      if (cached && cached.weather) {
        appState.airQuality = cached.airQuality || null;
        appState.weather = cached.weather;
        appState.selectedHourIdx = 0;
        appState.lastUpdatedAt = new Date(cached.savedAt);
        setStationSyncState('error');
        const cachedTimeStr = appState.lastUpdatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        if (el.lastUpdatedTag) el.lastUpdatedTag.textContent = `Cached ${cachedTimeStr}`;
        renderAllWeatherData(cached.weather);
        if (el.weatherStatusBanner) {
          el.weatherStatusBanner.classList.remove('hidden');
          el.weatherStatusBanner.classList.add('error');
          if (el.weatherStatusText) {
            el.weatherStatusText.textContent = `Offline or service unreachable — showing cached reading for ${loc.name} from ${cachedTimeStr}.`;
          }
          if (el.weatherRetryBtn) {
            el.weatherRetryBtn.classList.remove('hidden');
          }
        }
        return;
      }

      setStationSyncState('error');
      if (el.lastUpdatedTag) el.lastUpdatedTag.textContent = 'No Data';
      const isRateLimited = err && err.status === 429;
      const retryMins = appState.refreshIntervalMins > 0 ? appState.refreshIntervalMins : 10;
      const reasonText = isRateLimited
        ? `Weather service busy (rate limit) for ${loc.name} — retrying in ${retryMins} min.`
        : `Unable to load live weather for ${loc.name}. Data unavailable.`;
      renderNoData(reasonText);
      if (el.weatherStatusBanner) {
        el.weatherStatusBanner.classList.remove('hidden');
        el.weatherStatusBanner.classList.add('error');
        if (el.weatherStatusText) {
          el.weatherStatusText.textContent = reasonText;
        }
        if (el.weatherRetryBtn) {
          el.weatherRetryBtn.classList.remove('hidden');
        }
      }
    }
  }

  const WEATHER_CACHE_KEY = 'pawcast_weather_cache_v1';
  const WEATHER_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

  function getWeatherCacheLocKey(loc) {
    if (!loc || typeof loc.lat !== 'number' || typeof loc.lon !== 'number') return null;
    return `${loc.lat.toFixed(2)},${loc.lon.toFixed(2)}`;
  }

  function saveWeatherCache(loc, weather, airQuality) {
    const key = getWeatherCacheLocKey(loc);
    if (!key || !weather || !weather.current) return;
    try {
      const store = loadJSON(WEATHER_CACHE_KEY, {});
      const cleanStore = (store && typeof store === 'object' && !Array.isArray(store)) ? store : {};
      cleanStore[key] = {
        savedAt: Date.now(),
        weather,
        airQuality: airQuality || null
      };
      // Keep at most 8 most-recently cached cities to keep localStorage lean
      const keys = Object.keys(cleanStore);
      if (keys.length > 8) {
        keys.sort((a, b) => (cleanStore[b].savedAt || 0) - (cleanStore[a].savedAt || 0));
        keys.slice(8).forEach(k => delete cleanStore[k]);
      }
      saveJSON(WEATHER_CACHE_KEY, cleanStore);
    } catch (_) {
      /* ignore quota/storage errors */
    }
  }

  function loadWeatherCache(loc, nowMs = Date.now()) {
    const key = getWeatherCacheLocKey(loc);
    if (!key) return null;
    try {
      const store = loadJSON(WEATHER_CACHE_KEY, null);
      if (!store || typeof store !== 'object' || !store[key]) return null;
      const entry = store[key];
      if (!entry.savedAt || (nowMs - entry.savedAt) > WEATHER_CACHE_MAX_AGE_MS) return null;
      if (!entry.weather || !entry.weather.current || !Array.isArray(entry.weather.hourly) || !Array.isArray(entry.weather.daily)) {
        return null;
      }
      // Rehydrate Date instances serialized to ISO strings in JSON
      const weather = {
        ...entry.weather,
        hourly: entry.weather.hourly.map(h => ({ ...h, time: new Date(h.isoTime || h.time) })),
        daily: entry.weather.daily.map(d => ({ ...d, date: new Date(d.isoDate ? `${d.isoDate}T12:00:00Z` : d.date) }))
      };
      return { savedAt: entry.savedAt, weather, airQuality: entry.airQuality || null };
    } catch (_) {
      return null;
    }
  }

  function renderNoData(reasonText) {
    appState.weather = null;
    appState.todayAllergyProfile = null;
    if (el.quickVerdictStrip) el.quickVerdictStrip.className = 'quick-verdict-strip status-unknown';
    if (el.verdictKicker) el.verdictKicker.textContent = `RIGHT NOW FOR ${getActiveDog().name.toUpperCase()}`;
    if (el.verdictHeadline) el.verdictHeadline.textContent = 'No data · Walk conditions unavailable';
    setCharlieSprite(document.getElementById('charlie-overview-sprite'), null);
    setCharlieSprite(document.getElementById('charlie-pack-sprite'), null);
    const bestPlan = document.getElementById('walk-plan-best');
    if (bestPlan) bestPlan.textContent = 'Best time: unavailable · No forecast';
    document.querySelectorAll('.walk-dur-btn').forEach((btn) => {
      const mins = parseInt(btn.dataset.mins, 10) || 30;
      btn.textContent = `${mins} min · unavailable`;
    });
    const qwTitle = document.getElementById('quick-walk-title');
    const qwCopy = document.getElementById('quick-walk-copy');
    if (qwTitle) qwTitle.textContent = 'Quick walk: unavailable';
    if (qwCopy) qwCopy.textContent = 'No forecast is loaded, so walk conditions are unknown.';
    if (el.verdictPillAir) el.verdictPillAir.textContent = 'Air —';
    if (el.verdictPillPavement) el.verdictPillPavement.textContent = 'Pavement —';
    if (el.verdictPillWindow) el.verdictPillWindow.textContent = 'Best Window: —';
    if (el.verdictPackStrip) el.verdictPackStrip.classList.add('hidden');
    if (el.currentTemp) el.currentTemp.textContent = '—';
    if (el.heroFeelsInline) el.heroFeelsInline.textContent = 'Feels —';
    if (el.tempHigh) el.tempHigh.textContent = 'HIGH —';
    if (el.tempLow) el.tempLow.textContent = 'LOW —';
    if (el.weatherConditionText) el.weatherConditionText.textContent = 'DATA UNAVAILABLE';
    if (el.weatherMainEmoji) el.weatherMainEmoji.textContent = '⚠️';

    if (el.boxHeatSafety) el.boxHeatSafety.className = 'instrument-gauge status-unknown';
    if (el.heatStatusPill) {
      el.heatStatusPill.textContent = 'NO DATA';
      el.heatStatusPill.className = 'status-pill status-unknown';
    }
    if (el.heatStatusTitle) el.heatStatusTitle.textContent = 'Weather data unavailable';
    if (el.heatSafetyDesc) el.heatSafetyDesc.textContent = reasonText || 'Live weather telemetry could not be loaded.';

    if (el.boxPawSafety) el.boxPawSafety.className = 'instrument-gauge status-unknown';
    if (el.pawStatusPill) {
      el.pawStatusPill.textContent = 'NO DATA';
      el.pawStatusPill.className = 'status-pill status-unknown';
    }
    if (el.pawStatusTitle) el.pawStatusTitle.textContent = 'Walk check unavailable';
    if (el.pawSafetyDesc) {
      el.pawSafetyDesc.textContent = "We could not load weather data, so we can't estimate pavement heat. Use the 7-second bare-hand test before walking.";
    }
    if (el.walkChecklistRow) el.walkChecklistRow.innerHTML = '';
    if (el.packAdvisoryBanner) el.packAdvisoryBanner.classList.add('hidden');

    if (el.heroAllergyPill) {
      el.heroAllergyPill.textContent = '🌿 Allergy: Unavailable';
      el.heroAllergyPill.className = 'hero-allergy-pill';
    }
    if (el.heroDominantPollen) el.heroDominantPollen.textContent = 'Top: —';
    if (el.heroAqiPill) el.heroAqiPill.textContent = 'AQI —';
    if (el.allergyDataSourceTag) el.allergyDataSourceTag.textContent = 'Unavailable';
    if (el.aqiBadge) el.aqiBadge.textContent = 'US AQI: Unavailable';
    if (el.allergyOverallBadge) {
      el.allergyOverallBadge.textContent = 'NO DATA';
      el.allergyOverallBadge.className = 'status-pill status-unknown';
    }
    if (el.allergyProtocolCard) el.allergyProtocolCard.className = 'allergy-protocol-card';
    if (el.allergyVerdictTitle) el.allergyVerdictTitle.textContent = 'Air Quality & Pollen Unavailable';
    if (el.allergyVerdictDesc) el.allergyVerdictDesc.textContent = 'Weather and air quality data could not be loaded.';
    if (el.symptomWatchRow) el.symptomWatchRow.innerHTML = '';

    document.querySelectorAll('.resp-val, .sensor-reading, .surf-mono-val, .allergen-level, .aqi-val').forEach(node => {
      node.textContent = '—';
    });
    document.querySelectorAll('.sensor-sub').forEach(node => {
      node.textContent = 'Data unavailable';
    });
    document.querySelectorAll('.allergen-bar-fill, .sensor-fill').forEach(bar => {
      bar.style.width = '0%';
    });
    document.querySelectorAll('.aqi-cell').forEach(cell => cell.classList.add('is-unavailable'));
  }

  async function fetchAirQualityData(lat, lon, signal) {
    try {
      const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm10,pm2_5,ozone,dust,grass_pollen,birch_pollen,ragweed_pollen,alder_pollen,mugwort_pollen,olive_pollen&hourly=us_aqi,grass_pollen,birch_pollen,ragweed_pollen,alder_pollen,mugwort_pollen,olive_pollen&forecast_days=7&timezone=auto`;
      const res = await fetch(url, signal ? { signal } : undefined);
      if (!res.ok) return null;
      const raw = await res.json();
      const current = raw.current || {};
      const dailyByDate = {};
      if (raw.hourly && Array.isArray(raw.hourly.time)) {
        raw.hourly.time.forEach((isoStr, idx) => {
          const dayKey = isoStr.slice(0, 10);
          if (!dailyByDate[dayKey]) {
            dailyByDate[dayKey] = {
              us_aqi: null,
              grass_pollen: null,
              birch_pollen: null,
              ragweed_pollen: null,
              alder_pollen: null,
              mugwort_pollen: null,
              olive_pollen: null
            };
          }
          const bucket = dailyByDate[dayKey];
          ['us_aqi', 'grass_pollen', 'birch_pollen', 'ragweed_pollen', 'alder_pollen', 'mugwort_pollen', 'olive_pollen'].forEach(k => {
            const val = raw.hourly[k] ? raw.hourly[k][idx] : null;
            if (typeof val === 'number' && !isNaN(val)) {
              bucket[k] = bucket[k] === null ? val : Math.max(bucket[k], val);
            }
          });
        });
      }
      current._dailyByDate = dailyByDate;
      return current;
    } catch (e) {
      console.warn('Air quality fetch warning:', e);
      return null;
    }
  }

  function computeAeroallergenProfile(curWeather, aqData, lat, targetDate = new Date()) {
    const tempF = (curWeather.tempC * 9 / 5) + 32;
    const rh = curWeather.humidity || 50;
    const windMph = (curWeather.windKmh || 8) * 0.621371;
    const pop = typeof curWeather.pop === 'number' ? curWeather.pop : 0;
    const isRaining = (curWeather.weatherCode >= 51 && curWeather.weatherCode <= 82) || pop >= 65;
    const dateObj = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const month = dateObj.getMonth();
    const adjMonth = lat >= 0 ? month : (month + 6) % 12;

    const rainWashout = isRaining ? 0.35 : (pop >= 40 ? 0.72 : 1.0);
    const windDispersion = Math.min(1.35, 0.8 + (windMph / 25));

    let hasLivePollen = false;

    let grassScore = 1.2;
    if (aqData && typeof aqData.grass_pollen === 'number' && aqData.grass_pollen !== null) {
      grassScore = Math.min(10, (aqData.grass_pollen / 60) * 10);
      hasLivePollen = true;
    } else {
      let seasonalBase = 1.0;
      if (adjMonth >= 4 && adjMonth <= 6) seasonalBase = 6.8;
      else if (adjMonth === 3 || adjMonth === 7) seasonalBase = 4.5;
      else if (adjMonth === 8 || adjMonth === 9) seasonalBase = 2.6;
      const tempFactor = tempF < 42 ? 0.15 : tempF > 92 ? 0.7 : 1.0;
      grassScore = seasonalBase * tempFactor * windDispersion * rainWashout;
    }

    let treeScore = 1.0;
    const rawTree = aqData && (aqData.birch_pollen !== null && aqData.birch_pollen !== undefined || aqData.alder_pollen !== null && aqData.alder_pollen !== undefined)
      ? (aqData.birch_pollen || 0) + (aqData.alder_pollen || 0) + (aqData.olive_pollen || 0)
      : null;
    if (rawTree !== null) {
      treeScore = Math.min(10, (rawTree / 120) * 10);
      hasLivePollen = true;
    } else {
      let seasonalBase = 0.8;
      if (adjMonth >= 2 && adjMonth <= 4) seasonalBase = 7.4;
      else if (adjMonth === 1 || adjMonth === 5) seasonalBase = 4.2;
      else if (adjMonth === 9) seasonalBase = 1.5;
      const tempFactor = tempF < 36 ? 0.1 : 1.0;
      treeScore = seasonalBase * tempFactor * windDispersion * rainWashout;
    }

    let weedScore = 1.5;
    const rawWeed = aqData && (aqData.ragweed_pollen !== null && aqData.ragweed_pollen !== undefined || aqData.mugwort_pollen !== null && aqData.mugwort_pollen !== undefined)
      ? (aqData.ragweed_pollen || 0) + (aqData.mugwort_pollen || 0)
      : null;
    if (rawWeed !== null) {
      weedScore = Math.min(10, (rawWeed / 80) * 10);
      hasLivePollen = true;
    } else {
      let seasonalBase = 1.0;
      if (adjMonth >= 7 && adjMonth <= 9) seasonalBase = 6.9;
      else if (adjMonth === 6 || adjMonth === 10) seasonalBase = 3.8;
      const frostKill = tempF <= 32 ? 0.1 : tempF < 50 ? 0.55 : 1.05;
      weedScore = seasonalBase * frostKill * windDispersion * rainWashout;
    }

    const humidityFactor = rh >= 80 ? 2.1 : rh >= 65 ? 1.45 : rh <= 35 ? 0.5 : 0.9;
    const autumnLeafFactor = (adjMonth >= 8 && adjMonth <= 10) ? 1.4 : 1.0;
    const rainBoost = isRaining ? 1.35 : (pop >= 45 ? 1.15 : 1.0);
    const freezeFactor = tempF < 32 ? 0.15 : 1.0;
    let moldScore = Math.min(10, 2.2 * humidityFactor * autumnLeafFactor * rainBoost * freezeFactor);

    grassScore = Math.max(0.2, Math.min(10, Number(grassScore.toFixed(1))));
    treeScore = Math.max(0.2, Math.min(10, Number(treeScore.toFixed(1))));
    weedScore = Math.max(0.2, Math.min(10, Number(weedScore.toFixed(1))));
    moldScore = Math.max(0.2, Math.min(10, Number(moldScore.toFixed(1))));

    const channels = [
      { name: 'Grass', score: grassScore },
      { name: 'Tree', score: treeScore },
      { name: 'Weed', score: weedScore },
      { name: 'Mold', score: moldScore }
    ];
    channels.sort((a, b) => b.score - a.score);
    const dominant = channels[0];
    const maxScore = dominant.score;
    let tier = 'Low';
    let statusClass = 'green';
    if (maxScore >= 6.5) {
      tier = 'High';
      statusClass = 'red';
    } else if (maxScore >= 3.5) {
      tier = 'Mod';
      statusClass = 'yellow';
    }

    const hasLiveAqi = !!(aqData && typeof aqData.us_aqi === 'number');
    const usAqi = hasLiveAqi ? Math.round(aqData.us_aqi) : null;
    const pm25 = (aqData && typeof aqData.pm2_5 === 'number') ? aqData.pm2_5.toFixed(1) : null;
    const pm10 = (aqData && typeof aqData.pm10 === 'number') ? aqData.pm10.toFixed(1) : null;
    const ozone = (aqData && typeof aqData.ozone === 'number') ? Math.round(aqData.ozone) : null;

    return {
      grassScore,
      treeScore,
      weedScore,
      moldScore,
      maxScore,
      dominantName: dominant.name,
      tier,
      statusClass,
      usAqi,
      pm25,
      pm10,
      ozone,
      hasLivePollen,
      hasLiveAqi
    };
  }

  function renderAllergyTelemetry(curWeather) {
    if (!el.pollenGrassVal) return null;
    const pet = getActiveDog();
    const profile = computeAeroallergenProfile(curWeather, appState.airQuality, appState.location ? appState.location.lat : 0);
    appState.todayAllergyProfile = profile;

    if (el.allergyDataSourceTag) {
      if (profile.hasLivePollen && profile.hasLiveAqi) {
        el.allergyDataSourceTag.textContent = 'Live CAMS Pollen + EPA AQI · Est. Mold';
      } else if (profile.hasLiveAqi) {
        el.allergyDataSourceTag.textContent = 'Live EPA AQI · Estimated Pollen/Mold (Seasonal Model)';
      } else {
        el.allergyDataSourceTag.textContent = 'Estimated (Seasonal Model) · AQI Unavailable';
      }
    }

    const estSuffix = profile.hasLivePollen ? '' : ' Est.';
    const setChannelUI = (valEl, barEl, score, alwaysEstimated = false) => {
      let tier = 'LOW';
      let cls = 'safe';
      if (score >= 6.5) {
        tier = 'HIGH';
        cls = 'danger';
      } else if (score >= 3.5) {
        tier = 'MODERATE';
        cls = 'caution';
      }
      const suffix = alwaysEstimated ? ' Est.' : estSuffix;
      valEl.textContent = `${tier} (${score.toFixed(1)} / 10${suffix})`;
      barEl.className = `allergen-bar-fill ${cls}`;
      barEl.style.width = `${Math.max(5, score * 10)}%`;
    };

    setChannelUI(el.pollenGrassVal, el.pollenGrassBar, profile.grassScore, false);
    setChannelUI(el.pollenTreeVal, el.pollenTreeBar, profile.treeScore, false);
    setChannelUI(el.pollenWeedVal, el.pollenWeedBar, profile.weedScore, false);
    setChannelUI(el.pollenMoldVal, el.pollenMoldBar, profile.moldScore, true);

    const setAqCell = (valEl, text, isAvail) => {
      if (!valEl) return;
      valEl.textContent = isAvail ? text : '—';
      const cell = valEl.closest('.aqi-cell');
      if (cell) cell.classList.toggle('is-unavailable', !isAvail);
    };

    setAqCell(el.aqiNumVal, `${profile.usAqi}`, profile.usAqi !== null);
    setAqCell(el.pm25Val, `${profile.pm25} µg/m³`, profile.pm25 !== null);
    setAqCell(el.pm10Val, `${profile.pm10} µg/m³`, profile.pm10 !== null);
    setAqCell(el.ozoneVal, `${profile.ozone} µg/m³`, profile.ozone !== null);

    let aqiCat = null;
    if (profile.usAqi !== null) {
      if (profile.usAqi > 300) aqiCat = 'HAZARDOUS';
      else if (profile.usAqi > 200) aqiCat = 'VERY UNHEALTHY';
      else if (profile.usAqi > 150) aqiCat = 'UNHEALTHY';
      else if (profile.usAqi > 100) aqiCat = 'UNHEALTHY FOR SENSITIVE';
      else if (profile.usAqi > 50) aqiCat = 'MODERATE';
      else aqiCat = 'GOOD';
      el.aqiBadge.textContent = `US AQI: ${profile.usAqi} (${aqiCat})`;
    } else {
      el.aqiBadge.textContent = 'US AQI: Unavailable';
    }

    const maxPollen = profile.maxScore;
    const isAtopicDog = pet.allergy === 'sensitive';
    const isBrachy = pet.snout === 'brachy';
    const effectivePollenRisk = maxPollen + (isAtopicDog ? 1.5 : 0);
    const effectiveAqiRisk = profile.usAqi !== null ? (profile.usAqi + (isBrachy ? 20 : 0)) : 0;

    let overallStatus = 'green';
    let badgeLabel = profile.hasLivePollen ? 'ALLERGY RISK: LOW' : 'EST. ALLERGY: LOW';
    let shortRiskLabel = 'Low';
    let verdictTitle = profile.hasLiveAqi ? 'Clean Air & Low Estimated Pollen' : 'Low Estimated Seasonal Pollen (AQI Unavailable)';
    let verdictDesc = profile.hasLiveAqi
      ? `Air quality is ${aqiCat.toLowerCase()} (AQI ${profile.usAqi}) with low ${profile.hasLivePollen ? '' : 'estimated '}pollen. Comfortable conditions for walking ${pet.name}.`
      : `Live air-quality telemetry is currently unavailable. Seasonal weather model indicates low pollen/mold activity for ${pet.name}.`;
    let sinusLabel = '🌬️ Sinus / Hay Fever: Low (Est.)';
    let exerciseLabel = profile.hasLiveAqi ? '🏃 Outdoor Exercise: Ideal' : '🏃 Air Quality: Unavailable';
    let canineLabel = `🐾 ${pet.name}: Standard Coat Check`;

    if (effectivePollenRisk >= 6.8 || (profile.usAqi !== null && effectiveAqiRisk >= 115)) {
      overallStatus = 'red';
      badgeLabel = profile.hasLivePollen ? 'ALLERGY RISK: HIGH' : 'EST. ALLERGY: HIGH';
      shortRiskLabel = 'High';
      verdictTitle = profile.usAqi !== null && effectiveAqiRisk >= 115
        ? 'Elevated Air Quality & Allergen Advisory'
        : 'High Estimated Pollen & Spore Activity';
      verdictDesc = `Elevated ${profile.usAqi !== null && effectiveAqiRisk >= 115 ? `air pollution (AQI ${profile.usAqi}) or ` : ''}seasonal aeroallergen estimate. Limit prolonged afternoon exertion and wipe ${pet.name}'s paws and coat after walks.`;
      sinusLabel = '🌬️ Sinus / Hay Fever: High (Est.)';
      exerciseLabel = (profile.usAqi !== null && profile.usAqi > 100) ? '🏃 Exercise: Limit Cardio' : '🏃 Exercise: Morning Best';
      canineLabel = `🐾 ${pet.name}: Wipe Paws & Coat`;
    } else if (effectivePollenRisk >= 3.8 || (profile.usAqi !== null && effectiveAqiRisk >= 65)) {
      overallStatus = 'yellow';
      badgeLabel = profile.hasLivePollen ? 'ALLERGY RISK: MODERATE' : 'EST. ALLERGY: MODERATE';
      shortRiskLabel = 'Moderate';
      verdictTitle = 'Moderate Estimated Pollen & Spore Activity';
      verdictDesc = `Moderate ${profile.hasLivePollen ? '' : 'estimated '}pollen and mold spore activity${profile.hasLiveAqi ? ` (AQI ${profile.usAqi})` : ' (live AQI unavailable)'}. Quick paw rinse advised for ${pet.name} after grassy walks.`;
      sinusLabel = '🌬️ Sinus / Hay Fever: Moderate (Est.)';
      exerciseLabel = profile.hasLiveAqi ? '🏃 Outdoor Exercise: Good' : '🏃 Air Quality: Unavailable';
      canineLabel = `🐾 ${pet.name}: Rinse Paws if Itchy`;
    }

    // Update Hero Real-Time Allergy Bar
    if (el.heroAllergyPill) {
      const prefix = profile.hasLivePollen ? '🌿 Allergy:' : '🌿 Est. Allergy:';
      el.heroAllergyPill.textContent = `${prefix} ${shortRiskLabel} (${profile.maxScore.toFixed(1)}/10)`;
      el.heroAllergyPill.className = `hero-allergy-pill ${overallStatus === 'green' ? '' : overallStatus}`.trim();
    }
    if (el.heroDominantPollen) {
      el.heroDominantPollen.textContent = `Top: ${profile.dominantName} (${profile.maxScore.toFixed(1)})`;
    }
    if (el.heroAqiPill) {
      if (profile.usAqi !== null) {
        const aqiShort = profile.usAqi <= 50 ? 'Good' : profile.usAqi <= 100 ? 'Mod' : 'High';
        el.heroAqiPill.textContent = `AQI ${profile.usAqi} · ${aqiShort}`;
      } else {
        el.heroAqiPill.textContent = 'AQI Unavailable';
      }
    }

    el.allergyOverallBadge.textContent = badgeLabel;
    el.allergyProtocolCard.className = `allergy-protocol-card status-${overallStatus}`;
    el.allergyOverallBadge.className = `status-pill status-${overallStatus}`;
    el.allergyOverallBadge.removeAttribute('style');

    el.allergyVerdictTitle.textContent = verdictTitle;
    el.allergyVerdictDesc.textContent = verdictDesc;
    if (el.symptomWatchRow) {
      el.symptomWatchRow.innerHTML = `
        <span class="symptom-chip">${escapeHtml(sinusLabel)}</span>
        <span class="symptom-chip">${escapeHtml(exerciseLabel)}</span>
        <span class="symptom-chip">${escapeHtml(canineLabel)}</span>
      `;
    }

    return { profile, overallStatus };
  }

  async function fetchOpenMeteoData(lat, lon, signal) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,weather_code,pressure_msl,surface_pressure,wind_speed_10m,uv_index,visibility,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset&forecast_days=8&timezone=auto`;
    const res = await fetch(url, signal ? { signal } : undefined);
    if (!res.ok) {
      const err = new Error(`Open-Meteo HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return parseOpenMeteoPayload(await res.json());
  }

  function formatLocalHourFromIso(isoStr) {
    if (!isoStr || isoStr.length < 13) return '';
    const hr = parseInt(isoStr.slice(11, 13), 10);
    if (isNaN(hr)) return '';
    const h12 = hr % 12 || 12;
    return `${h12}${hr < 12 ? 'AM' : 'PM'}`;
  }

  function parseOpenMeteoPayload(raw) {
    const cur = raw.current;
    const h = raw.hourly;
    const d = raw.daily;
    const locTz = raw.timezone || null;

    // Use the location's own local wall-clock time (cur.time) instead of browser timezone (F10)
    const curTimeIso = typeof cur.time === 'string' ? cur.time : '';
    const curHourPrefix = curTimeIso.slice(0, 13); // "YYYY-MM-DDTHH"
    let startHourIdx = 0;
    if (curHourPrefix) {
      const foundIdx = h.time.findIndex(t => t.slice(0, 13) >= curHourPrefix);
      if (foundIdx >= 0) startHourIdx = foundIdx;
    }

    const hourlyList = [];
    for (let i = startHourIdx; i < startHourIdx + 24 && i < h.time.length; i++) {
      const isoStr = h.time[i];
      const hrNum = parseInt(isoStr.slice(11, 13), 10);
      const isNowSlot = i === startHourIdx;
      hourlyList.push({
        time: new Date(isoStr),
        isoTime: isoStr,
        hourLabel: formatLocalHourFromIso(isoStr),
        tempC: (isNowSlot && typeof cur.temperature_2m === 'number') ? cur.temperature_2m : h.temperature_2m[i],
        feelsC: (isNowSlot && typeof cur.apparent_temperature === 'number') ? cur.apparent_temperature : h.apparent_temperature[i],
        humidity: (isNowSlot && typeof cur.relative_humidity_2m === 'number') ? cur.relative_humidity_2m : h.relative_humidity_2m[i],
        dewC: h.dew_point_2m[i],
        pop: h.precipitation_probability[i] || 0,
        weatherCode: (isNowSlot && typeof cur.weather_code === 'number') ? cur.weather_code : h.weather_code[i],
        windKmh: (isNowSlot && typeof cur.wind_speed_10m === 'number') ? cur.wind_speed_10m : h.wind_speed_10m[i],
        uv: h.uv_index[i] || 0,
        visibilityM: h.visibility ? h.visibility[i] : 16000,
        isDay: (isNowSlot && typeof cur.is_day === 'number') ? (cur.is_day === 1) : (h.is_day ? h.is_day[i] === 1 : (hrNum >= 6 && hrNum < 20))
      });
    }

    const todayStr = curTimeIso ? curTimeIso.slice(0, 10) : new Date().toLocaleDateString('en-CA');
    let startDayIdx = d.time.findIndex(t => t >= todayStr);
    if (startDayIdx < 0) startDayIdx = 0;

    const dailyList = [];
    for (let i = startDayIdx; i < d.time.length && dailyList.length < 7; i++) {
      dailyList.push({
        date: new Date(d.time[i] + 'T12:00:00Z'),
        isoDate: d.time[i],
        maxTempC: d.temperature_2m_max[i],
        minTempC: d.temperature_2m_min[i],
        weatherCode: d.weather_code[i],
        pop: d.precipitation_probability_max[i] || 0,
        precipSumMm: d.precipitation_sum ? (d.precipitation_sum[i] || 0) : 0,
        maxWindKmh: d.wind_speed_10m_max ? (d.wind_speed_10m_max[i] || 10) : 10,
        uv: d.uv_index_max[i] || 0,
        sunrise: d.sunrise ? d.sunrise[i] : null,
        sunset: d.sunset ? d.sunset[i] : null
      });
    }

    const curHourRef = hourlyList[0] || {};

    return {
      timezone: locTz,
      currentDateIso: todayStr,
      current: {
        tempC: cur.temperature_2m,
        feelsC: cur.apparent_temperature,
        humidity: cur.relative_humidity_2m,
        weatherCode: cur.weather_code,
        windKmh: cur.wind_speed_10m,
        gustKmh: cur.wind_gusts_10m || Math.round(cur.wind_speed_10m * 1.35),
        windDir: cur.wind_direction_10m,
        pressure: typeof cur.pressure_msl === 'number' ? cur.pressure_msl : cur.surface_pressure,
        precipMm: cur.precipitation || 0,
        visibilityM: curHourRef.visibilityM || 16093,
        isDay: cur.is_day === 1,
        dewC: typeof curHourRef.dewC === 'number' ? curHourRef.dewC : (cur.temperature_2m - ((100 - cur.relative_humidity_2m) / 5)),
        pop: typeof curHourRef.pop === 'number' ? curHourRef.pop : 0,
        uv: typeof curHourRef.uv === 'number' ? curHourRef.uv : 0
      },
      hourly: hourlyList,
      daily: dailyList
    };
  }

  async function fetchNWSData(lat, lon, signal) {
    try {
      const nwsOpts = { headers: { 'User-Agent': 'PawCastFieldStation/6.0' } };
      if (signal) nwsOpts.signal = signal;
      const pointRes = await fetch(`https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`, nwsOpts);
      if (!pointRes.ok) return null;
      const pointData = await pointRes.json();

      const hRes = await fetch(pointData.properties.forecastHourly, nwsOpts);
      if (!hRes.ok) return null;
      const hData = await hRes.json();

      const periods = hData.properties.periods;
      if (!periods || !periods.length) return null;

      const first = periods[0];
      const tempC = (first.temperature - 32) * 5 / 9;

      const allHourly = periods.map(p => {
        const pC = (p.temperature - 32) * 5 / 9;
        return {
          time: new Date(p.startTime),
          tempC: pC,
          feelsC: pC,
          humidity: p.relativeHumidity ? p.relativeHumidity.value : 50,
          dewC: pC - 5,
          pop: p.probabilityOfPrecipitation ? p.probabilityOfPrecipitation.value || 0 : 0,
          weatherCode: nwsConditionToCode(p.shortForecast),
          windKmh: parseWindSpeedKmh(p.windSpeed),
          uv: p.isDaytime ? 4 : 0,
          visibilityM: 16093,
          isDay: p.isDaytime
        };
      });

      const curWindKmh = parseWindSpeedKmh(first.windSpeed);
      return {
        current: {
          tempC,
          feelsC: tempC,
          humidity: first.relativeHumidity ? first.relativeHumidity.value : 50,
          weatherCode: nwsConditionToCode(first.shortForecast),
          windKmh: curWindKmh,
          gustKmh: Math.round(curWindKmh * 1.35),
          windDir: 180,
          pressure: 1015,
          precipMm: 0,
          visibilityM: 16093,
          isDay: first.isDaytime,
          dewC: tempC - 5,
          pop: first.probabilityOfPrecipitation ? first.probabilityOfPrecipitation.value || 0 : 0,
          uv: first.isDaytime ? 4 : 0
        },
        hourly: allHourly.slice(0, 24),
        daily: buildDailyFromHourly(allHourly)
      };
    } catch (e) {
      return null;
    }
  }

  // ==========================================================================
  // UNIT FORMATTING & THERMODYNAMIC GROUND SURFACE MODEL
  // ==========================================================================
  function fmtTempF(tempF, showUnit = true) {
    if (appState.units === 'imperial') {
      return `${Math.round(tempF)}°${showUnit ? 'F' : ''}`;
    }
    return `${Math.round((tempF - 32) * 5 / 9)}°${showUnit ? 'C' : ''}`;
  }

  function fmtTempC(tempC, showUnit = true) {
    if (appState.units === 'imperial') {
      return `${Math.round((tempC * 9 / 5) + 32)}°${showUnit ? 'F' : ''}`;
    }
    return `${Math.round(tempC)}°${showUnit ? 'C' : ''}`;
  }

  // NWS Rothfusz Regression Heat Index (valid for T >= 80°F & RH >= 40%; otherwise Steadman/ambient)
  function computeNwsHeatIndexF(T, R) {
    if (T < 80) {
      const simple = 0.5 * (T + 61.0 + ((T - 68.0) * 1.2) + (R * 0.094));
      return simple >= 80 ? simple : T;
    }
    let hi = -42.379 + 2.04901523 * T + 10.14333127 * R
      - 0.22475541 * T * R - 0.00683783 * T * T - 0.05481717 * R * R
      + 0.00122874 * T * T * R + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
    if (R < 13 && T >= 80 && T <= 112) {
      hi -= ((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
    } else if (R > 85 && T >= 80 && T <= 87) {
      hi += ((R - 85) / 10) * ((87 - T) / 5);
    }
    return hi;
  }

  function calculateSurfaceTemps(tempF, isDay = true, uv = 3, windMph = 5) {
    let solarHeatMultiplier = 0.0;
    if (isDay && uv > 0) {
      if (uv <= 2) solarHeatMultiplier = 0.20;
      else if (uv <= 5) solarHeatMultiplier = 0.55;
      else if (uv <= 8) solarHeatMultiplier = 0.85;
      else solarHeatMultiplier = 1.0;
    }

    // Peak sun-add of +60°F matches the cited 40–60°F asphalt-over-air range
    // (AAHA: https://www.aaha.org/resources/how-to-protect-dog-paws-from-hot-pavement/).
    // WSU CVM, citing Berens, JAMA 1970: asphalt ~125°F at 77°F air (~+48°F) and
    // ~135°F at 86°F air (~+49°F) in calm sun. UV scales the add; wind cools 0.2°F/mph.
    // Caution band 105°F and burn band 125°F follow WSU CVM / Royal Kennel Club guidance.
    const maxSolarAdd = 60;
    const windCooling = windMph * 0.2;
    const asphaltAdd = (maxSolarAdd * solarHeatMultiplier) - windCooling;
    const asphaltF = Math.round(Math.max(tempF, tempF + Math.max(0, asphaltAdd)));
    // Accurate grass temp even in sub-freezing winter conditions
    const grassF = Math.round(tempF - (isDay ? 2 : 4));

    return {
      asphaltF,
      asphaltC: Math.round((asphaltF - 32) * 5 / 9),
      grassF,
      grassC: Math.round((grassF - 32) * 5 / 9),
      solarMultiplier: solarHeatMultiplier
    };
  }

  function calculateDualSafetyIndex(tempC, humidity, windKmh, isDay = true, uv = 3, petOverride = null) {
    const tempF = (tempC * 9 / 5) + 32;
    const windMph = windKmh * 0.621371;
    const pet = petOverride || getActiveDog();
    const surfaces = calculateSurfaceTemps(tempF, isDay, uv, windMph);

    const aspDisp = fmtTempF(surfaces.asphaltF, true);
    const grsDisp = fmtTempF(surfaces.grassF, true);
    const airDisp = fmtTempF(tempF, true);

    let pawStatus = 'green';
    let pawPill = 'PAWS SAFE';
    let pawTitle = 'All Surfaces Safe';
    let pawDesc = `Asphalt (~${aspDisp}) and lawn turf (~${grsDisp}) are comfortable for walking ${pet.name}.`;

    if (surfaces.asphaltF >= 125) {
      pawStatus = 'red';
      pawPill = 'HOT ASPHALT';
      pawTitle = 'Asphalt Paw Burn Hazard';
      pawDesc = `Blacktop is ~${aspDisp} in direct sun. Walk ${pet.name} on natural grass (~${grsDisp}) or shaded paths.`;
    } else if (surfaces.asphaltF >= 105) {
      pawStatus = 'yellow';
      pawPill = 'WARM PAVEMENT';
      pawTitle = 'Warm Blacktop Surface';
      pawDesc = `Asphalt is warming (~${aspDisp}). Prefer grassy park strips (~${grsDisp}) for ${pet.name}.`;
    }

    if (tempF < 32) {
      if (tempF < 20) {
        pawStatus = 'red';
        pawPill = 'FREEZE HAZARD';
        pawTitle = 'Sub-Freezing Ground & Salt';
        pawDesc = `Frigid pavement (~${aspDisp}) and road de-icers. Winter booties or a coat advised for ${pet.name}.`;
      } else {
        pawStatus = 'yellow';
        pawPill = 'CHILLY GROUND';
        pawTitle = 'Frosty Pavement & Salt Watch';
        pawDesc = `Near-freezing ground (~${aspDisp}). Wipe ${pet.name}'s paws after walks if sidewalks are salted.`;
      }
    }

    let heatSensitivityOffset = 0;
    if (pet.snout === 'brachy') heatSensitivityOffset += 5;
    if (pet.coat === 'double' || pet.coat === 'dark') heatSensitivityOffset += 3;
    if (pet.size === 'small' || pet.size === 'large') heatSensitivityOffset += 2;
    if (pet.age === 'senior' || pet.age === 'puppy') heatSensitivityOffset += 2;

    const heatIndexF = computeNwsHeatIndexF(tempF, humidity);
    const adjustedHeatIndex = heatIndexF + heatSensitivityOffset;
    const heatIdxDisp = fmtTempF(heatIndexF, true);

    let heatStatus = 'green';
    let heatPill = 'COMFORTABLE';
    let heatTitle = 'Pleasant Outdoor Weather';
    let heatDesc = `Comfortable air mass (${airDisp}, ${humidity}% RH) for outdoor activities, recreation, and walking.`;

    if (tempF >= 90 || adjustedHeatIndex >= 94) {
      heatStatus = 'red';
      heatPill = 'HEAT ADVISORY';
      heatTitle = 'High Heat & Humidity Load';
      heatDesc = `Hot NWS heat index (${heatIdxDisp}). Stay hydrated, seek shade midday, and keep ${pet.name}'s walks brief${pet.snout === 'brachy' ? ' (extra caution for flat-faced dogs per AVMA)' : ''}.`;
    } else if (tempF >= 80 || adjustedHeatIndex >= 83) {
      heatStatus = 'yellow';
      heatPill = 'WARM & HUMID';
      heatTitle = 'Warm Outdoor Conditions';
      heatDesc = `Warm air (${airDisp}, heat index ${heatIdxDisp}). Bring water for extended outdoor exercise or walks with ${pet.name}.`;
    } else if (tempF < 32) {
      heatStatus = 'yellow';
      heatPill = 'FREEZING';
      heatTitle = 'Below-Freezing Temperatures';
      heatDesc = `Sub-freezing air (${airDisp}). Dress in warm layers and watch for icy patches.`;
    } else if (tempF < 48) {
      heatStatus = 'green';
      heatPill = 'CRISP / BRISK';
      heatTitle = 'Crisp Jacket Weather';
      heatDesc = `Cool, refreshing conditions (${airDisp}). Light jacket recommended; great cooling weather for ${pet.name}.`;
    }

    return {
      pawStatus,
      pawPill,
      pawTitle,
      pawDesc,
      heatStatus,
      heatPill,
      heatTitle,
      heatDesc,
      surfaces,
      tempF,
      feelsF: heatIndexF
    };
  }

  function classifyBarometricPressure(hPa) {
    if (typeof hPa !== 'number' || Number.isNaN(hPa)) return 'Standard · Steady';
    if (hPa >= 1020) return 'High Pressure · Fair';
    if (hPa <= 1008) return 'Low Pressure · Unsettled';
    return 'Standard · Steady';
  }

  function getWalkWindowCautionLabel(saf, hourData) {
    const pop = hourData && typeof hourData.pop === 'number' ? hourData.pop : 0;
    if (saf.tempF < 20) return 'Frigid · Booties Advised';
    if (saf.tempF < 32) return 'Frosty · Salt Watch';
    if (saf.surfaces && saf.surfaces.asphaltF >= 105) return 'Shade / Grass Advised';
    if (pop >= 40) return 'Rain · Wet Paws';
    if (saf.heatStatus === 'yellow') return 'Warm · Bring Water';
    return 'Fair Conditions';
  }

  function getDynamicWeatherTip(cur, safety) {
    if (safety.surfaces.asphaltF >= 105) {
      return '✋ Tip: Test sun-baked pavement with your bare hand for 7 seconds';
    }
    if (safety.tempF < 20) {
      return '🧊 Tip: Sub-freezing ground — use booties & wipe de-icer salt after walks';
    }
    if (safety.tempF < 32) {
      return '❄️ Tip: Frosty sidewalks — rinse & dry paws after walking on salted paths';
    }
    if ((cur.pop || 0) >= 50 || (cur.precipMm || 0) > 0) {
      return '🌧️ Tip: Wet pavement — towel-dry between paw pads after your walk';
    }
    if (safety.heatStatus === 'yellow' || safety.heatStatus === 'red') {
      return '💧 Tip: Warm air — carry fresh water and take shaded rest breaks';
    }
    return '🐾 Tip: Comfortable surface & air temps — great window for a full walk';
  }

  function statusRank(s) {
    return s === 'red' ? 2 : s === 'yellow' ? 1 : 0;
  }

  // ==========================================================================
  // RENDER TELEMETRY TO INSTRUMENT PANELS
  // ==========================================================================
  function renderAllWeatherData(data) {
    const isImp = appState.units === 'imperial';
    const cur = data.current;
    const pet = getActiveDog();
    const todayDaily = data.daily[0] || {};
    const condition = getWeatherConditionInfo(cur.weatherCode, cur.isDay);
    const rainEl = document.getElementById('hero-rain-inline');
    const windEl = document.getElementById('hero-wind-inline');
    const humEl = document.getElementById('hero-humidity-inline');
    if (rainEl) rainEl.textContent = `Rain ${cur.pop || 0}%`;
    if (humEl) humEl.textContent = `Humidity ${cur.humidity}%`;
    if (windEl) {
      const windVal = appState.units === 'imperial' ? Math.round(cur.windKmh * 0.621371) : Math.round(cur.windKmh);
      const windUnit = appState.units === 'imperial' ? 'mph' : 'km/h';
      windEl.textContent = `Wind ${windVal} ${windUnit} ${degToCompass(cur.windDir)}`;
    }

    // Weather-aware subtle ambient theme
    document.body.classList.remove('theme-default', 'theme-sunny', 'theme-rainy', 'theme-snowy');
    document.body.classList.add(`theme-${condition.theme}`);
    document.body.classList.toggle('is-night-mode', !cur.isDay);

    const mainTemp = isImp ? Math.round((cur.tempC * 9 / 5) + 32) : Math.round(cur.tempC);
    const feelsTemp = isImp ? Math.round((cur.feelsC * 9 / 5) + 32) : Math.round(cur.feelsC);
    const dewDisp = isImp ? Math.round((cur.dewC * 9 / 5) + 32) : Math.round(cur.dewC);
    const unitSym = isImp ? '°F' : '°C';
    const compassDir = degToCompass(cur.windDir);
    const windSpeedVal = isImp ? Math.round(cur.windKmh * 0.621371) : Math.round(cur.windKmh);
    const gustSpeedVal = isImp ? Math.round((cur.gustKmh || cur.windKmh * 1.3) * 0.621371) : Math.round(cur.gustKmh || cur.windKmh * 1.3);
    const speedUnit = isImp ? 'mph' : 'km/h';
    const windSpeedStr = `${windSpeedVal} ${speedUnit}`;

    const highC = typeof todayDaily.maxTempC === 'number' ? todayDaily.maxTempC : cur.tempC + 3;
    const lowC = typeof todayDaily.minTempC === 'number' ? todayDaily.minTempC : cur.tempC - 4;
    const highDisp = isImp ? Math.round((highC * 9 / 5) + 32) : Math.round(highC);
    const lowDisp = isImp ? Math.round((lowC * 9 / 5) + 32) : Math.round(lowC);

    // Location-local date display (avoids browser timezone mismatch, F10)
    if (el.currentDate && data.currentDateIso) {
      el.currentDate.textContent = new Date(data.currentDateIso + 'T12:00:00Z').toLocaleDateString('en-US', {
        weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC'
      });
    }

    el.currentTemp.textContent = `${mainTemp}°`;
    if (el.heroFeelsInline) el.heroFeelsInline.textContent = `Feels ${feelsTemp}${unitSym}`;
    el.tempHigh.textContent = `HIGH ${highDisp}°`;
    el.tempLow.textContent = `LOW ${lowDisp}°`;
    el.weatherConditionText.textContent = condition.label.toUpperCase();
    el.weatherMainEmoji.textContent = condition.emoji;
    el.weatherMainEmoji.title = `${condition.label}: ${condition.detail}`;

    const safety = calculateDualSafetyIndex(cur.tempC, cur.humidity, cur.windKmh, cur.isDay, cur.uv);

    // Card 1: Today's Weather Summary
    el.boxHeatSafety.className = `instrument-gauge status-${safety.heatStatus}`;
    if (el.heatStatusPill) {
      el.heatStatusPill.className = 'status-pill';
      el.heatStatusPill.textContent = safety.heatPill;
    }
    el.heatStatusTitle.textContent = safety.heatTitle;
    el.heatSafetyDesc.textContent = safety.heatDesc;
    el.feelsLikeVal.textContent = `${feelsTemp}${unitSym}`;
    el.humidityVal.innerHTML = `${cur.humidity}%<span class="mini-sub-break">Dew ${dewDisp}${unitSym}</span>`;

    if (el.heroWindVal) {
      el.heroWindVal.textContent = `${windSpeedVal} ${speedUnit} ${compassDir} (G${gustSpeedVal})`;
    }
    if (el.heroSunVal) {
      el.heroSunVal.textContent = formatSunTimes(todayDaily.sunrise, todayDaily.sunset);
    }
    renderSolarDaylightArc(todayDaily.sunrise, todayDaily.sunset);
    const visMiles = ((cur.visibilityM || 16093) / 1609.34).toFixed(1);
    const visKm = ((cur.visibilityM || 16093) / 1000).toFixed(1);
    const visStr = isImp ? `${Math.min(10, Number(visMiles)).toFixed(1)} mi` : `${Math.min(16, Number(visKm)).toFixed(1)} km`;
    if (el.heroVisVal) el.heroVisVal.textContent = visStr;
    if (el.heroMoonVal) el.heroMoonVal.textContent = getLunarPhase();

    // Update Dynamic Thermal Scale Labels (°F / °C)
    if (el.scaleLblFreeze) {
      el.scaleLblFreeze.textContent = isImp ? '32°F Freeze' : '0°C Freeze';
      el.scaleLblIdeal.textContent = isImp ? '85°F Mild' : '29°C Mild';
      el.scaleLblWarm.textContent = isImp ? '105°F Caution' : '41°C Caution';
      el.scaleLblHot.textContent = isImp ? '125°F+ Burn Risk' : '52°C+ Burn Risk';
    }

    // Render Air Quality first so walk status can include AQI
    const allergyResult = renderAllergyTelemetry(cur);

    // Card 2: Dog Walk & Pavement Check
    const combinedNow = getCombinedWalkStatus(pet, safety, allergyResult, cur);
    if (combinedNow.blocksGood && combinedNow.level !== 'green') {
      if (safety.heatStatus === 'green') {
        if (el.heatStatusPill) {
          el.heatStatusPill.className = `status-pill status-${combinedNow.level === 'red' ? 'red' : 'yellow'}`;
          el.heatStatusPill.textContent = combinedNow.level === 'red' ? 'ALERT' : 'CHECK ALERT';
        }
        if (el.heatStatusTitle) el.heatStatusTitle.textContent = 'Walk conditions follow the current warning';
        if (el.heatSafetyDesc) el.heatSafetyDesc.textContent = `${combinedNow.headline} Air is ${fmtTempF(safety.tempF, true)}.`;
      }
      if (el.allergyVerdictDesc && /walking|Comfortable|Ideal|Good/.test(el.allergyVerdictDesc.textContent || '')) {
        const aqiBit = allergyResult && allergyResult.profile && allergyResult.profile.hasLiveAqi
          ? `Air quality is AQI ${allergyResult.profile.usAqi}. `
          : '';
        el.allergyVerdictDesc.textContent = `${aqiBit}${combinedNow.headline}`;
      }
      if (el.symptomWatchRow) {
        el.symptomWatchRow.querySelectorAll('.symptom-chip').forEach((chip) => {
          if (/Outdoor Exercise: (Ideal|Good)/.test(chip.textContent || '')) {
            chip.textContent = combinedNow.level === 'red' ? '🏃 Outdoor Exercise: Wait' : '🏃 Outdoor Exercise: Caution';
          }
        });
      }
    }
    const surfaceLevel = combinedNow.level === 'red' || safety.pawStatus === 'red' ? 'red' : (combinedNow.level === 'yellow' || safety.pawStatus === 'yellow' ? 'yellow' : safety.pawStatus);
    el.boxPawSafety.className = `instrument-gauge status-${surfaceLevel}`;
    if (el.pawStatusPill) {
      if (combinedNow.blocksGood && safety.surfaces.asphaltF < 125 && safety.pawStatus !== 'red' && safety.heatStatus !== 'red') {
        el.pawStatusPill.className = `status-pill status-${combinedNow.level === 'red' ? 'red' : 'yellow'}`;
        el.pawStatusPill.textContent = combinedNow.level === 'red' ? 'ALERT' : 'CHECK ALERT';
      } else {
        el.pawStatusPill.className = `status-pill status-${safety.pawStatus}`;
        el.pawStatusPill.textContent = safety.pawPill;
      }
    }
    if (el.pawStatusTitle) {
      el.pawStatusTitle.textContent = combinedNow.blocksGood && combinedNow.level !== 'green' && safety.pawStatus === 'green'
        ? combinedNow.headline
        : safety.pawTitle;
    }
    if (el.pawSafetyDesc) el.pawSafetyDesc.textContent = '7-second test: if the pavement is too hot for your hand, it is too hot for paws.';
    el.asphaltTempVal.textContent = fmtTempF(safety.surfaces.asphaltF, true);
    el.asphaltTempVal.className = `surf-mono-val ${safety.pawStatus === 'red' ? 'danger-text' : safety.pawStatus === 'yellow' ? 'warn-text' : ''}`.trim();
    el.grassTempVal.textContent = fmtTempF(safety.surfaces.grassF, true);
    el.grassTempVal.className = `surf-mono-val ${safety.surfaces.grassF < 25 ? 'warn-text' : 'safe-text'}`;

    if (el.subjectCoatVal) el.subjectCoatVal.textContent = `🐾 ${pet.name} · ${capitalize(pet.coat)} Coat`;
    if (el.weeklyPackTag) el.weeklyPackTag.textContent = `🌿 Daily Pollen & 🐾 Walk tags for: ${pet.name}`;

    if (el.pawThermalNeedle) {
      const clampedF = Math.max(25, Math.min(145, safety.surfaces.asphaltF));
      const pct = ((clampedF - 25) / (145 - 25)) * 92 + 4;
      el.pawThermalNeedle.style.left = `${pct.toFixed(1)}%`;
      if (el.pawThermalTrack) {
        const pawAria = combinedNow.blocksGood && combinedNow.level !== 'green' && safety.pawStatus === 'green'
          ? combinedNow.headline
          : safety.pawTitle;
        el.pawThermalTrack.setAttribute('aria-label', `Estimated pavement temperature: ${fmtTempF(safety.surfaces.asphaltF, true)} (${pawAria})`);
      }
    }

    renderWalkChecklist(cur, safety, pet, allergyResult);
    renderWalkDurationOutlook(cur, data.hourly, todayDaily.sunset, pet);
    renderCrossPackAdvisory(cur, safety, pet, allergyResult);

    // Detailed Weather Metrics
    el.metricPop.textContent = `${cur.pop}%`;
    if (el.barPop) el.barPop.style.width = `${Math.min(100, cur.pop)}%`;
    const todayPrecipMm = todayDaily.precipSumMm || cur.precipMm || 0;
    if (el.metricPrecipSub) {
      const precipDisp = isImp ? `${(todayPrecipMm / 25.4).toFixed(2)} in` : `${todayPrecipMm.toFixed(1)} mm`;
      el.metricPrecipSub.textContent = `${precipDisp} expected today`;
    }

    el.metricWind.textContent = `${windSpeedStr} ${compassDir}`;
    if (el.metricGustSub) el.metricGustSub.textContent = `Gusts to ${gustSpeedVal} ${speedUnit}`;

    el.metricHumidity.textContent = `${cur.humidity}%`;
    if (el.barHum) el.barHum.style.width = `${Math.min(100, cur.humidity)}%`;
    if (el.metricHumSub) {
      el.metricHumSub.textContent = cur.humidity > 70 ? 'Humid / Muggy air mass' : cur.humidity < 30 ? 'Crisp / Dry air mass' : 'Comfortable air moisture';
    }

    el.metricUv.textContent = `${cur.uv} (${getUvCategory(cur.uv)})`;
    if (el.barUv) el.barUv.style.width = `${Math.min(100, (cur.uv / 11) * 100)}%`;
    if (el.metricUvSub) {
      el.metricUvSub.textContent = cur.uv >= 6 ? 'High UV — Sunscreen & shade advised' : cur.uv >= 3 ? 'Moderate UV — Sunglasses/SPF midday' : 'Low solar UV exposure';
    }

    el.metricDewpoint.textContent = `${dewDisp}${unitSym}`;
    if (el.metricVisSub) el.metricVisSub.textContent = `Visibility: ${visStr}`;

    const hPa = Math.round(cur.pressure || 1015);
    const inHg = (hPa * 0.02953).toFixed(2);
    const baroRegime = classifyBarometricPressure(hPa);
    if (el.sensorsSummaryTag) {
      const tipStatus = getCombinedWalkStatus(pet, safety, allergyResult, cur);
      el.sensorsSummaryTag.textContent = tipStatus.blocksGood && tipStatus.level !== 'green'
        ? tipStatus.headline
        : getDynamicWeatherTip(cur, safety);
    }
    if (isImp) {
      el.metricPressure.textContent = `${inHg} inHg`;
      if (el.baroUnitLabel) el.baroUnitLabel.textContent = 'inHg';
      if (el.metricBaroSub) el.metricBaroSub.textContent = `${hPa} hPa · ${baroRegime}`;
    } else {
      el.metricPressure.textContent = `${hPa} hPa`;
      if (el.baroUnitLabel) el.baroUnitLabel.textContent = 'hPa';
      if (el.metricBaroSub) el.metricBaroSub.textContent = `${inHg} inHg · ${baroRegime}`;
    }

    renderDailyForecast(data.daily);
    appState._lastSafety = safety;
    appState._lastAllergyResult = allergyResult;
    const bestWindowLabel = renderWalkWindows(data.hourly);
    appState._lastBestWindowLabel = bestWindowLabel;
    renderQuickVerdictStrip(cur, safety, pet, bestWindowLabel, allergyResult);
    renderHourlyForecast(data.hourly);
    renderHourlyPreview(data.hourly);
    renderWalkDesk(cur, safety, pet, data, allergyResult, bestWindowLabel);
    scheduleHashRealign();
  }

  function evaluatePackVerdicts(dogs, cur, allergyResult = null) {
    if (!Array.isArray(dogs) || !cur || typeof cur.tempC !== 'number') return [];
    const results = [];
    for (const dog of dogs) {
      if (!dog || typeof dog !== 'object' || !dog.name) continue;
      const saf = calculateDualSafetyIndex(cur.tempC, cur.humidity || 50, cur.windKmh || 5, cur.isDay !== false, cur.uv || 0, dog);
      let level = statusRank(saf.pawStatus) >= statusRank(saf.heatStatus) ? saf.pawStatus : saf.heatStatus;
      let tag = 'Good';

      const needsCoat = saf.tempF < 36 && (dog.size === 'small' || dog.coat === 'short' || dog.coat === 'hairless' || dog.age === 'puppy' || dog.age === 'senior');
      const pollenAlert = allergyResult && dog.allergy === 'sensitive' && allergyResult.profile && allergyResult.profile.maxScore >= 3.5;

      if (saf.pawStatus === 'red') {
        tag = saf.tempF < 20 ? 'Frigid' : 'Hot Asphalt';
      } else if (saf.heatStatus === 'red') {
        tag = 'Heat Alert';
      } else if (saf.pawStatus === 'yellow') {
        tag = saf.tempF < 32 ? 'Frosty' : 'Warm Asphalt';
      } else if (saf.heatStatus === 'yellow') {
        tag = 'Warm';
      } else if (needsCoat) {
        level = 'yellow';
        tag = 'Coat Advised';
      } else if (pollenAlert) {
        level = 'yellow';
        tag = 'Pollen Watch';
      }

      const combined = getCombinedWalkStatus(dog, saf, allergyResult, cur);
      if ((combined.level === 'red' || combined.level === 'yellow') && statusRank(combined.level) >= statusRank(level)) {
        level = combined.level;
        tag = combined.level === 'red' ? 'Alert' : 'Caution';
      }

      results.push({ id: dog.id, name: dog.name, level, tag });
    }
    return results;
  }

  function renderQuickVerdictStrip(cur, safety, pet, bestWindowLabel, allergyResult = null) {
    if (!el.quickVerdictStrip) return;
    const combined = getCombinedWalkStatus(pet, safety, allergyResult, cur);
    const worst = combined.level === 'red' ? 'red' : combined.level === 'yellow' ? 'yellow' : 'green';
    el.quickVerdictStrip.className = `quick-verdict-strip status-${worst}`;

    if (el.verdictKicker) {
      el.verdictKicker.textContent = `RIGHT NOW FOR ${pet.name.toUpperCase()} · ${getLocationDisplayName(appState.location).toUpperCase()}`;
    }
    if (el.verdictHeadline) {
      const headline = formatWalkIndicator(pet, safety, allergyResult, cur);
      el.verdictHeadline.textContent = headline;
      announceWalkStatus(headline);
    }
    if (el.verdictPillAir) {
      el.verdictPillAir.textContent = `Air ${fmtTempC(cur.tempC, true)}`;
    }
    if (el.verdictPillPavement) {
      el.verdictPillPavement.textContent = `Pavement ~${fmtTempF(safety.surfaces.asphaltF, true)}`;
    }
    if (el.verdictPillWindow) {
      el.verdictPillWindow.textContent = combined.blocksGood && combined.level !== 'green'
        ? 'Best Window: Wait'
        : `Best Window: ${bestWindowLabel || 'See 24-Hr'}`;
    }

    // Multi-dog side-by-side pack comparison strip (shown when 2+ dogs are saved)
    if (el.verdictPackStrip) {
      if (appState.dogs.length >= 2) {
        const verdicts = evaluatePackVerdicts(appState.dogs, cur, allergyResult);
        const visible = verdicts.slice(0, 5);
        el.verdictPackStrip.classList.remove('hidden');
        el.verdictPackStrip.innerHTML = `<span class="pack-strip-label">Pack Check:</span>` +
          visible.map(v => {
            const isActive = v.id === pet.id;
            return `<button type="button" class="pack-compare-chip status-${v.level} ${isActive ? 'is-active' : ''}" data-pack-dog-id="${escapeHtml(v.id)}" aria-pressed="${isActive ? 'true' : 'false'}" title="Switch active walk telemetry to ${escapeHtml(v.name)}"><span class="pack-dot ${v.level}" aria-hidden="true"></span><span>${escapeHtml(v.name)}</span><span class="pack-chip-status">· ${escapeHtml(v.tag)}</span></button>`;
          }).join('') +
          (verdicts.length > 5 ? `<span class="pack-more-pill">+${verdicts.length - 5} more</span>` : '');

        el.verdictPackStrip.querySelectorAll('.pack-compare-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            playHardwareClick(720);
            setActiveDog(btn.dataset.packDogId);
          });
        });
      } else {
        el.verdictPackStrip.classList.add('hidden');
      }
    }
  }

  function evaluateWalkDurationOutlook(durationMins, cur, hourly, sunsetIso, pet, nowDate = new Date()) {
    if (!cur || typeof cur.tempC !== 'number') {
      return { level: 'green', text: 'Select a location to check mid-walk outlook.' };
    }
    const mins = Math.max(15, Math.min(120, Number(durationMins) || 30));
    const endDate = new Date(nowDate.getTime() + mins * 60000);
    const nextSlot = (Array.isArray(hourly) && hourly.length > 1) ? hourly[1] : null;
    const nowSaf = calculateDualSafetyIndex(cur.tempC, cur.humidity || 50, cur.windKmh || 5, cur.isDay !== false, cur.uv || 0, pet);
    const endSaf = nextSlot
      ? calculateDualSafetyIndex(nextSlot.tempC, nextSlot.humidity || 50, nextSlot.windKmh || 5, nextSlot.isDay !== false, nextSlot.uv || 0, pet)
      : nowSaf;

    const maxAsphaltF = Math.max(nowSaf.surfaces.asphaltF, endSaf.surfaces.asphaltF);
    const maxPop = Math.max(cur.pop || 0, nextSlot ? (nextSlot.pop || 0) : 0);
    const minTempF = Math.min(nowSaf.tempF, endSaf.tempF);
    const warnings = [];
    let level = 'green';

    if (maxAsphaltF >= 125) {
      level = 'red';
      warnings.push(`asphalt reaches ~${fmtTempF(maxAsphaltF, true)} (burn risk — grass/shade only)`);
    } else if (maxAsphaltF >= 105) {
      level = level === 'red' ? 'red' : 'yellow';
      warnings.push(`pavement warms to ~${fmtTempF(maxAsphaltF, true)}`);
    }

    if (minTempF < 20) {
      level = 'red';
      warnings.push(`frigid air (${fmtTempF(minTempF, true)}) — keep walk brief`);
    } else if (minTempF < 32) {
      level = level === 'red' ? 'red' : 'yellow';
      warnings.push(`below freezing (${fmtTempF(minTempF, true)}) — watch for ice & salt`);
    }

    if (maxPop >= 45) {
      level = level === 'red' ? 'red' : 'yellow';
      warnings.push(`rain chance rises to ${maxPop}% — pack a towel`);
    }

    if (sunsetIso) {
      const sunset = new Date(sunsetIso);
      if (!Number.isNaN(sunset.getTime()) && nowDate < sunset && endDate >= sunset) {
        level = level === 'red' ? 'red' : 'yellow';
        const setStr = sunset.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' AM', 'a').replace(' PM', 'p');
        warnings.push(`crosses sunset (${setStr}) — bring reflective gear/light`);
      }
    }

    if (warnings.length === 0) {
      return {
        level: 'green',
        text: `✓ ${mins}-min walk stays steady · Pavement ~${fmtTempF(nowSaf.surfaces.asphaltF, true)} · ${maxPop}% rain`
      };
    }
    return {
      level,
      text: `${level === 'red' ? '🚨' : '⚠️'} ${mins}-min walk: ${warnings.join('; ')}.`
    };
  }

  function hourWalkLevel(hour, idx = 0, feed = null, nowMs = Date.now()) {
    if (!hour) return 'green';
    const saf = calculateDualSafetyIndex(hour.tempC, hour.humidity, hour.windKmh, hour.isDay, hour.uv);
    let level = saf.pawStatus === 'red' || saf.heatStatus === 'red' ? 'red'
      : saf.pawStatus === 'yellow' || saf.heatStatus === 'yellow' ? 'yellow' : 'green';
    const activeFeed = feed || appState._alertFeed;
    if (hourCoveredByAlert(hour.time, activeFeed)) {
      const covering = ((activeFeed && activeFeed.alerts) || []).filter((alert) => {
        const hourMs = hour.time instanceof Date ? hour.time.getTime() : new Date(hour.time).getTime();
        const start = alert.onset ? new Date(alert.onset).getTime() : hourMs;
        const endStamp = alert.ends || alert.expires;
        const end = endStamp ? new Date(endStamp).getTime() : hourMs + 3600000;
        return hourMs < end && (hourMs + 3600000) > start;
      });
      const worstRank = covering.reduce((max, alert) => Math.max(max, alert.rank || 0), 0);
      const alertLevel = worstRank >= 3 ? 'red' : 'yellow';
      if (levelRank(alertLevel) > levelRank(level)) level = alertLevel;
    }
    if (idx === 0) {
      const pet = getActiveDog();
      const hourSafety = calculateDualSafetyIndex(hour.tempC, hour.humidity, hour.windKmh, hour.isDay, hour.uv, pet);
      const combined = getCombinedWalkStatus(pet, hourSafety, appState._lastAllergyResult, hour, activeFeed, nowMs);
      if ((combined.level === 'red' || combined.level === 'yellow') && levelRank(combined.level) > levelRank(level)) {
        level = combined.level;
      }
    }
    return level;
  }

  function hourCoveredByAlert(hourDate, feed = null) {
    feed = feed || appState._alertFeed;
    if (!feed || !Array.isArray(feed.alerts) || !hourDate) return false;
    const hourMs = hourDate instanceof Date ? hourDate.getTime() : new Date(hourDate).getTime();
    if (Number.isNaN(hourMs)) return false;
    return feed.alerts.some((alert) => {
      const start = alert.onset ? new Date(alert.onset).getTime() : hourMs;
      const endStamp = alert.ends || alert.expires;
      const end = endStamp ? new Date(endStamp).getTime() : hourMs + 3600000;
      if (Number.isNaN(start) || Number.isNaN(end)) return alertIsInEffect(alert, hourMs);
      return hourMs < end && (hourMs + 3600000) > start;
    });
  }

  function renderWalkDurationOutlook(cur, hourly, sunsetIso, pet) {
    if (!el.walkDurationVerdict) return;
    const mins = appState.walkDurationMins || 30;
    const override = getCombinedWalkStatus(pet, appState._lastSafety, appState._lastAllergyResult, cur);
    const durationAlert = walkDurationAlertLevel(mins);
    if ((override && override.blocksGood && override.level !== 'green') || !durationAlert.carefree) {
      const res = evaluateWalkDurationOutlook(mins, cur, hourly, sunsetIso, pet);
      const level = res.level === 'red' || durationAlert.level === 'red' || (override && override.level === 'red' && durationAlert.level !== 'green')
        ? 'red'
        : 'yellow';
      const alertText = durationAlert.alert && alertStartsLater(durationAlert.alert)
        ? `${durationAlert.alert.event} starts ${formatAlertWhen(durationAlert.alert.onset)} · ${alertUpcomingActionFor(durationAlert.alert.event, pet.name, durationAlert.alert.rank)}`
        : (override && override.headline);
      el.walkDurationVerdict.textContent = res.level === 'red' ? `${res.text} ${alertText || ''}`.trim() : (alertText || res.text);
      el.walkDurationVerdict.className = `walk-dur-verdict level-${level}`;
      return;
    }
    const res = evaluateWalkDurationOutlook(mins, cur, hourly, sunsetIso, pet);
    el.walkDurationVerdict.textContent = res.text;
    el.walkDurationVerdict.className = `walk-dur-verdict level-${res.level}`;
  }

  function renderWalkChecklist(cur, safety, pet, allergyResult) {
    if (!el.walkChecklistRow) return;
    const chips = [];

    if (safety.surfaces.asphaltF >= 125) {
      chips.push({ text: '🌿 Grass / Shade Only', cls: 'danger' });
      chips.push({ text: '✋ 7-Sec Hand Test', cls: 'danger' });
    } else if (safety.surfaces.asphaltF >= 105) {
      chips.push({ text: '🌿 Prefer Grass Strips', cls: 'warn' });
    }

    if (safety.heatStatus === 'red' || (pet.snout === 'brachy' && safety.tempF >= 78)) {
      chips.push({ text: '⏱️ Brief Walk', cls: 'danger' });
      chips.push({ text: '💧 Bring Water', cls: 'warn' });
    } else if (safety.heatStatus === 'yellow' || safety.tempF >= 74) {
      chips.push({ text: '💧 Bring Water', cls: 'warn' });
    }

    if (safety.tempF < 36 && (pet.size === 'small' || pet.coat === 'short' || pet.coat === 'hairless' || pet.age !== 'adult')) {
      chips.push({ text: '🧥 Coat Advised', cls: 'warn' });
    }
    if (safety.tempF < 32) {
      chips.push({ text: '🧂 Wipe Salt After', cls: 'warn' });
    }

    if (cur.pop >= 50 || (cur.weatherCode >= 51 && cur.weatherCode <= 82)) {
      chips.push({ text: '☔ Towel Ready', cls: '' });
    }

    if (allergyResult && (allergyResult.overallStatus === 'red' || (allergyResult.overallStatus === 'yellow' && pet.allergy === 'sensitive'))) {
      chips.push({ text: '🧼 Wipe Paws (Pollen)', cls: 'warn' });
    }

    if (cur.uv >= 6 && pet.coat === 'hairless') {
      chips.push({ text: '☀️ Pet-Safe SPF', cls: 'warn' });
    }

    const chipStatus = getCombinedWalkStatus(pet, calculateDualSafetyIndex(cur.tempC, cur.humidity || 50, cur.windKmh || 5, cur.isDay !== false, cur.uv || 0, pet), allergyResult, cur);
    if (chipStatus.blocksGood && chipStatus.level !== 'green') {
      chips.length = 0;
      chips.push({ text: chipStatus.headline, cls: chipStatus.level === 'red' ? 'danger' : 'warn' });
    } else if (chips.length === 0) {
      chips.push({ text: '✓ Standard Leash Walk', cls: '' });
      chips.push({ text: '💧 Fresh Water Home', cls: '' });
    }

    el.walkChecklistRow.innerHTML = chips.slice(0, 4).map(c =>
      `<span class="checklist-chip ${c.cls}">${escapeHtml(c.text)}</span>`
    ).join('');
  }

  function renderCrossPackAdvisory(cur, activeSafety, activePet, allergyResult) {
    if (!el.packAdvisoryBanner) return;
    if (appState.dogs.length <= 1) {
      el.packAdvisoryBanner.classList.add('hidden');
      return;
    }

    const activeRisk = Math.max(statusRank(activeSafety.pawStatus), statusRank(activeSafety.heatStatus));
    let stricterDog = null;
    let stricterReason = '';

    for (const dog of appState.dogs) {
      if (dog.id === activePet.id) continue;
      const dSafety = calculateDualSafetyIndex(cur.tempC, cur.humidity, cur.windKmh, cur.isDay, cur.uv, dog);
      const dRisk = Math.max(statusRank(dSafety.pawStatus), statusRank(dSafety.heatStatus));
      const allergyExtra = allergyResult && dog.allergy === 'sensitive' && activePet.allergy !== 'sensitive' && allergyResult.profile.maxScore >= 3.5;

      if (dRisk > activeRisk) {
        stricterDog = dog;
        stricterReason = dSafety.heatStatus === 'red' ? 'higher heat sensitivity' : 'stricter weather caution';
        break;
      } else if (allergyExtra) {
        stricterDog = dog;
        stricterReason = 'pollen sensitivity today';
      }
    }

    if (stricterDog) {
      el.packAdvisoryBanner.classList.remove('hidden');
      el.packAdvisoryBanner.textContent = `⚠️ Pack Note: ${stricterDog.name} has ${stricterReason} — click to switch profile →`;
      el.packAdvisoryBanner.onclick = () => {
        playHardwareClick(720);
        setActiveDog(stricterDog.id);
      };
    } else {
      el.packAdvisoryBanner.classList.add('hidden');
    }
  }

  // ==========================================================================
  // INTERACTIVE 7-DAY WEATHER FORECAST + TEMP RANGE BARS + DAY DETAIL DRAWER
  // ==========================================================================
  function renderDailyForecast(daily) {
    const isImp = appState.units === 'imperial';
    const pet = getActiveDog();
    el.dailyList.innerHTML = '';

    const sevenDays = [...daily];
    while (sevenDays.length > 0 && sevenDays.length < 7) {
      const last = sevenDays[sevenDays.length - 1];
      sevenDays.push({ ...last, date: new Date(last.date.getTime() + 86400000) });
    }
    const slice7 = sevenDays.slice(0, 7);

    // Compute weekly temperature spread for proportional range bars
    const allLows = slice7.map(d => d.minTempC);
    const allHighs = slice7.map(d => d.maxTempC);
    const weekMin = Math.min(...allLows);
    const weekMax = Math.max(...allHighs);
    const weekSpan = Math.max(1, weekMax - weekMin);

    const enrichedDays = [];

    slice7.forEach((d, i) => {
      const dateFmtOpts = d.isoDate ? { timeZone: 'UTC' } : {};
      const dayName = i === 0 ? 'TODAY' : d.date.toLocaleDateString('en-US', { weekday: 'short', ...dateFmtOpts }).toUpperCase();
      const fullDayName = i === 0 ? 'Today' : d.date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', ...dateFmtOpts });
      const dateSub = d.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...dateFmtOpts }).toUpperCase();
      const cond = getWeatherConditionInfo(d.weatherCode, true);
      const maxT = isImp ? Math.round((d.maxTempC * 9 / 5) + 32) : Math.round(d.maxTempC);
      const minT = isImp ? Math.round((d.minTempC * 9 / 5) + 32) : Math.round(d.minTempC);
      const windVal = isImp ? Math.round((d.maxWindKmh || 12) * 0.621371) : Math.round(d.maxWindKmh || 12);
      const windUnit = isImp ? 'mph' : 'km/h';

      const saf = calculateDualSafetyIndex(d.maxTempC, 50, d.maxWindKmh || 10, true, d.uv);
      let overallStatus = saf.pawStatus === 'red' || saf.heatStatus === 'red' ? 'red' :
                          saf.pawStatus === 'yellow' || saf.heatStatus === 'yellow' ? 'yellow' : 'green';
      let statusText = overallStatus === 'green'
        ? '🐾 Walk: Good'
        : overallStatus === 'yellow'
          ? (saf.tempF < 32 ? '🐾 Frosty' : (saf.surfaces.asphaltF >= 105 || saf.heatStatus === 'yellow') ? '🐾 Warm' : '🐾 Caution')
          : '🐾 Caution';
      if (d.pop >= 65 && overallStatus === 'green') {
        overallStatus = 'yellow';
        statusText = '🐾 Wet Walk';
      }
      if (i === 0) {
        const dayStatus = getCombinedWalkStatus(getActiveDog(), calculateDualSafetyIndex(d.maxTempC, 50, d.maxWindKmh || 10, true, d.uv), appState._lastAllergyResult, { weatherCode: d.weatherCode, pop: d.pop, tempC: d.maxTempC });
        if (dayStatus.blocksGood && dayStatus.level !== 'green' && overallStatus === 'green') {
          overallStatus = dayStatus.level === 'red' ? 'red' : 'yellow';
          statusText = dayStatus.level === 'red' ? '🐾 Walk: Alert' : '🐾 Walk: Caution';
        }
      }

      const dayIsoKey = d.isoDate || `${d.date.getFullYear()}-${String(d.date.getMonth() + 1).padStart(2, '0')}-${String(d.date.getDate()).padStart(2, '0')}`;
      let dayAllergy;
      if (i === 0 && appState.todayAllergyProfile) {
        // Reuse today's exact pollen profile so both panels always agree (F06)
        dayAllergy = appState.todayAllergyProfile;
      } else {
        const dailyAqBucket = (appState.airQuality && appState.airQuality._dailyByDate && appState.airQuality._dailyByDate[dayIsoKey])
          ? appState.airQuality._dailyByDate[dayIsoKey]
          : null;
        const estHumidity = d.pop >= 65 ? 78 : d.pop >= 35 ? 62 : 48;
        dayAllergy = computeAeroallergenProfile({
          tempC: d.maxTempC,
          humidity: estHumidity,
          windKmh: d.maxWindKmh || 12,
          weatherCode: d.weatherCode,
          pop: d.pop
        }, dailyAqBucket, appState.location.lat, d.date);
      }

      const isAtopicDog = pet.allergy === 'sensitive';
      const adjDayPollenScore = Math.min(10, dayAllergy.maxScore + (isAtopicDog ? 1.0 : 0));
      let allergyStatus = dayAllergy.statusClass;
      let allergyTier = dayAllergy.tier;
      if (adjDayPollenScore >= 6.5) {
        allergyStatus = 'red';
        allergyTier = 'High';
      } else if (adjDayPollenScore >= 3.5) {
        allergyStatus = 'yellow';
        allergyTier = 'Mod';
      }

      const leftPct = ((d.minTempC - weekMin) / weekSpan) * 100;
      const widthPct = Math.max(12, ((d.maxTempC - d.minTempC) / weekSpan) * 100);

      enrichedDays.push({
        day: d,
        idx: i,
        dayName,
        fullDayName,
        dateSub,
        cond,
        maxT,
        minT,
        windVal,
        windUnit,
        saf,
        overallStatus,
        statusText,
        dayAllergy,
        allergyStatus,
        allergyTier
      });

      const isSelected = appState.selectedDayIdx === i;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `week-day-card ${i === 0 ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`;
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      card.setAttribute('aria-expanded', isSelected ? 'true' : 'false');
      card.setAttribute('aria-label', `${dayName}, ${cond.label}, high ${maxT}, low ${minT}, rain ${d.pop} percent${overallStatus !== 'green' ? ', ' + statusText : ''}`);
      card.innerHTML = `
        <div class="wk-day-top">
          <span class="wk-day-name">${dayName}</span>
          <span class="wk-day-date">${dateSub}</span>
        </div>
        <span class="wk-day-emoji" aria-hidden="true">${cond.emoji}</span>
        <span class="wk-cond-label">${escapeHtml(cond.label)}</span>
        <div class="wk-temp-pair">
          <span class="wk-high">${maxT}°</span>
          <span class="wk-low">${minT}°</span>
        </div>
        <div class="wk-meta-row">
          <span class="wk-pop">Rain ${d.pop}%</span>
        </div>
        ${overallStatus !== 'green' ? `<span class="wk-paw-pill ${overallStatus}">${escapeHtml(statusText)}</span>` : ''}
      `;

      card.addEventListener('click', () => {
        playHardwareClick(690);
        appState.selectedDayIdx = appState.selectedDayIdx === i ? null : i;
        renderDailyForecast(daily);
      });

      el.dailyList.appendChild(card);
    });

    if (appState.selectedDayIdx !== null && enrichedDays[appState.selectedDayIdx]) {
      renderDayDetailDrawer(enrichedDays[appState.selectedDayIdx]);
    } else {
      closeDayDetailDrawer(true);
    }
  }

  function renderDayDetailDrawer(item) {
    if (!el.dayDetailDrawer) return;
    const isImp = appState.units === 'imperial';
    const pet = getActiveDog();
    const unitSym = isImp ? '°F' : '°C';
    const precipMm = item.day.precipSumMm || 0;
    const precipStr = isImp ? `${(precipMm / 25.4).toFixed(2)} in` : `${precipMm.toFixed(1)} mm`;
    const sunStr = item.day.sunrise && item.day.sunset ? formatSunTimes(item.day.sunrise, item.day.sunset) : 'Standard';

    const barCls = (score) => score >= 6.5 ? 'danger' : score >= 3.5 ? 'caution' : 'safe';

    el.dayDetailDrawer.classList.remove('hidden');
    el.dayDetailDrawer.innerHTML = `
      <div class="day-detail-top">
        <div class="day-detail-title-wrap">
          <span class="day-detail-emoji" aria-hidden="true">${item.cond.emoji}</span>
          <div>
            <h3 class="day-detail-heading">${escapeHtml(item.fullDayName)} — ${escapeHtml(item.cond.label)}</h3>
            <span class="day-detail-sub">${escapeHtml(item.cond.detail)}</span>
          </div>
        </div>
        <button type="button" id="close-day-detail-btn" class="hw-btn secondary sm-btn">Close Details ✕</button>
      </div>

      <div class="day-detail-grid">
        <div class="day-detail-metrics">
          <div class="resp-cell">
            <span class="resp-label">High / Low</span>
            <strong class="resp-val">${item.maxT}${unitSym} / ${item.minT}${unitSym}</strong>
          </div>
          <div class="resp-cell">
            <span class="resp-label">Rain &amp; Volume</span>
            <strong class="resp-val">${item.day.pop}% · ${precipStr}</strong>
          </div>
          <div class="resp-cell">
            <span class="resp-label">Peak Wind</span>
            <strong class="resp-val">${item.windVal} ${item.windUnit}</strong>
          </div>
          <div class="resp-cell">
            <span class="resp-label">Peak UV</span>
            <strong class="resp-val">${item.day.uv} (${getUvCategory(item.day.uv)})</strong>
          </div>
          <div class="resp-cell">
            <span class="resp-label">Peak Pavement</span>
            <strong class="resp-val">${fmtTempF(item.saf.surfaces.asphaltF, true)}</strong>
          </div>
          <div class="resp-cell">
            <span class="resp-label">Sunrise / Sunset</span>
            <strong class="resp-val">${sunStr}</strong>
          </div>
        </div>

        <div class="day-detail-pollen-box">
          <span class="mono-label">🌿 Daily Pollen &amp; Mold Outlook (Top: ${item.dayAllergy.dominantName})</span>
          <div class="mini-pollen-grid">
            <div class="mini-pollen-item">
              <div class="mini-pollen-head"><span>Grass</span><strong>${item.dayAllergy.grassScore}/10</strong></div>
              <div class="allergen-bar-track"><div class="allergen-bar-fill ${barCls(item.dayAllergy.grassScore)}" style="width:${item.dayAllergy.grassScore * 10}%"></div></div>
            </div>
            <div class="mini-pollen-item">
              <div class="mini-pollen-head"><span>Tree</span><strong>${item.dayAllergy.treeScore}/10</strong></div>
              <div class="allergen-bar-track"><div class="allergen-bar-fill ${barCls(item.dayAllergy.treeScore)}" style="width:${item.dayAllergy.treeScore * 10}%"></div></div>
            </div>
            <div class="mini-pollen-item">
              <div class="mini-pollen-head"><span>Weed</span><strong>${item.dayAllergy.weedScore}/10</strong></div>
              <div class="allergen-bar-track"><div class="allergen-bar-fill ${barCls(item.dayAllergy.weedScore)}" style="width:${item.dayAllergy.weedScore * 10}%"></div></div>
            </div>
            <div class="mini-pollen-item">
              <div class="mini-pollen-head"><span>Mold</span><strong>${item.dayAllergy.moldScore}/10</strong></div>
              <div class="allergen-bar-track"><div class="allergen-bar-fill ${barCls(item.dayAllergy.moldScore)}" style="width:${item.dayAllergy.moldScore * 10}%"></div></div>
            </div>
          </div>
        </div>
      </div>

      <div class="day-detail-advisory">
        <strong>🐾 Walk Forecast for ${escapeHtml(pet.name)}:</strong> ${escapeHtml(item.saf.pawDesc)}
      </div>
    `;

    const closeBtn = document.getElementById('close-day-detail-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        playHardwareClick(560);
        closeDayDetailDrawer();
      });
    }
  }

  function closeDayDetailDrawer(skipRerender = false) {
    appState.selectedDayIdx = null;
    if (el.dayDetailDrawer) el.dayDetailDrawer.classList.add('hidden');
    if (!skipRerender && appState.weather) {
      renderDailyForecast(appState.weather.daily);
    }
  }

  // ==========================================================================
  // INTERACTIVE 24-HOUR SVG CHART + SYNCHRONIZED HOURLY INSPECTOR
  // ==========================================================================
  function renderHourlyForecast(hourly) {
    if (!hourly || !hourly.length) return;
    const isImp = appState.units === 'imperial';
    el.hourlyScroller.innerHTML = '';

    const temps = hourly.map(h => isImp ? (h.tempC * 9 / 5) + 32 : h.tempC);
    const minT = Math.min(...temps) - 2;
    const maxT = Math.max(...temps) + 2;
    const rangeT = maxT - minT || 1;

    const svg = el.hourlySvg;
    svg.innerHTML = '';
    const width = 1000;
    const height = 205;
    const chartTop = 28;
    const chartBottom = 166;
    const points = [];

    // Defs: Warm gradient fill under temperature curve
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E56B25" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#E56B25" stop-opacity="0.01" />
      </linearGradient>
    `;
    svg.appendChild(defs);

    hourly.forEach((h, i) => {
      const x = hourly.length > 1 ? (i / (hourly.length - 1)) * (width - 64) + 32 : width / 2;
      const val = isImp ? (h.tempC * 9 / 5) + 32 : h.tempC;
      const y = chartBottom - ((val - minT) / rangeT) * (chartBottom - chartTop);
      const saf = calculateDualSafetyIndex(h.tempC, h.humidity, h.windKmh, h.isDay, h.uv);
      const timeStr = i === 0 ? 'NOW' : (h.hourLabel || h.time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }).replace(' ', ''));
      points.push({ x, y, val, pop: h.pop, safety: saf, timeStr, idx: i, raw: h });
    });

    // Subtle baseline
    const baseLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    baseLine.setAttribute('x1', '20');
    baseLine.setAttribute('x2', String(width - 20));
    baseLine.setAttribute('y1', String(chartBottom + 6));
    baseLine.setAttribute('y2', String(chartBottom + 6));
    baseLine.setAttribute('stroke', 'rgba(235, 230, 218, 0.14)');
    baseLine.setAttribute('stroke-width', '1');
    svg.appendChild(baseLine);

    // Rain probability bars
    points.forEach(p => {
      if (p.pop > 0) {
        const barH = (p.pop / 100) * 62;
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', String(p.x - 9));
        rect.setAttribute('y', String(chartBottom + 5 - barH));
        rect.setAttribute('width', '18');
        rect.setAttribute('height', String(barH));
        rect.setAttribute('fill', 'rgba(56, 189, 248, 0.24)');
        rect.setAttribute('rx', '2');
        svg.appendChild(rect);
      }
    });

    // Smooth Bezier curve + area fill
    let pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const cx = (p1.x + p2.x) / 2;
      pathD += ` C ${cx} ${p1.y}, ${cx} ${p2.y}, ${p2.x} ${p2.y}`;
    }

    const areaPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    areaPath.setAttribute('d', `${pathD} L ${points[points.length - 1].x} ${chartBottom + 5} L ${points[0].x} ${chartBottom + 5} Z`);
    areaPath.setAttribute('fill', 'url(#tempAreaGrad)');
    svg.appendChild(areaPath);

    const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    linePath.setAttribute('d', pathD);
    linePath.setAttribute('fill', 'none');
    linePath.setAttribute('stroke', '#E56B25');
    linePath.setAttribute('stroke-width', '2.5');
    svg.appendChild(linePath);

    // Selected vertical guide line + floating reticle overlay (fast O(1) scrubbing without SVG rebuild)
    const selPt = points[appState.selectedHourIdx] || points[0];
    const selLevel = hourWalkLevel(selPt.raw, selPt.idx);
    const selColor = selLevel === 'red' ? '#EF4444' : selLevel === 'yellow' ? '#EAB308' : '#22C55E';

    // Interactive Data Nodes & Labels
    points.forEach((p, i) => {
      const hourLevel = hourWalkLevel(p.raw, p.idx);
      let dotColor = '#22C55E';
      if (hourLevel === 'yellow') dotColor = '#EAB308';
      if (hourLevel === 'red') dotColor = '#EF4444';

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'svg-hour-hit');
      g.addEventListener('click', () => {
        playHardwareClick(680);
        selectHourIndex(i, false);
      });

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', String(p.x));
      circle.setAttribute('cy', String(p.y));
      circle.setAttribute('r', '4.2');
      circle.setAttribute('fill', dotColor);
      circle.setAttribute('stroke', '#0D0F11');
      circle.setAttribute('stroke-width', '2');

      const titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      titleEl.textContent = `${p.timeStr} · ${Math.round(p.val)}° · Rain ${p.pop}% · Pavement ~${fmtTempF(p.safety.surfaces.asphaltF, true)}`;
      circle.appendChild(titleEl);
      g.appendChild(circle);

      if (i % 2 === 0) {
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', String(p.x));
        text.setAttribute('y', String(p.y - 12));
        text.setAttribute('fill', '#CFCAC0');
        text.setAttribute('font-family', 'JetBrains Mono, monospace');
        text.setAttribute('font-size', '12');
        text.setAttribute('font-weight', '500');
        text.setAttribute('text-anchor', 'middle');
        text.textContent = `${Math.round(p.val)}°`;
        g.appendChild(text);
      }

      if (i % 3 === 0 || i === points.length - 1) {
        const timeTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        timeTxt.setAttribute('x', String(p.x));
        timeTxt.setAttribute('y', String(height - 10));
        timeTxt.setAttribute('fill', '#A3A096');
        timeTxt.setAttribute('font-family', 'JetBrains Mono, monospace');
        timeTxt.setAttribute('font-size', '12');
        timeTxt.setAttribute('text-anchor', 'middle');
        timeTxt.textContent = p.timeStr;
        g.appendChild(timeTxt);
      }

      svg.appendChild(g);
    });

    // Machined Active Scrubber Reticle Layer (always on top, O(1) attribute updates)
    const reticleLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    reticleLayer.setAttribute('id', 'hourly-reticle-layer');
    reticleLayer.setAttribute('pointer-events', 'none');

    const selGuide = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    selGuide.setAttribute('id', 'hourly-sel-guide');
    selGuide.setAttribute('x1', String(selPt.x));
    selGuide.setAttribute('x2', String(selPt.x));
    selGuide.setAttribute('y1', String(chartTop - 12));
    selGuide.setAttribute('y2', String(chartBottom + 6));
    selGuide.setAttribute('stroke', 'rgba(229, 107, 37, 0.72)');
    selGuide.setAttribute('stroke-dasharray', '3 3');
    selGuide.setAttribute('stroke-width', '1.6');
    reticleLayer.appendChild(selGuide);

    const selHalo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    selHalo.setAttribute('id', 'hourly-sel-halo');
    selHalo.setAttribute('cx', String(selPt.x));
    selHalo.setAttribute('cy', String(selPt.y));
    selHalo.setAttribute('r', '11');
    selHalo.setAttribute('fill', 'rgba(229, 107, 37, 0.25)');
    selHalo.setAttribute('stroke', '#E56B25');
    selHalo.setAttribute('stroke-width', '1.6');
    reticleLayer.appendChild(selHalo);

    const selDot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    selDot.setAttribute('id', 'hourly-sel-dot');
    selDot.setAttribute('cx', String(selPt.x));
    selDot.setAttribute('cy', String(selPt.y));
    selDot.setAttribute('r', '6');
    selDot.setAttribute('fill', selColor);
    selDot.setAttribute('stroke', '#0D0F11');
    selDot.setAttribute('stroke-width', '2');
    reticleLayer.appendChild(selDot);

    const selPillBg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    selPillBg.setAttribute('id', 'hourly-sel-pill-bg');
    selPillBg.setAttribute('x', String(Math.max(6, Math.min(width - 78, selPt.x - 36))));
    selPillBg.setAttribute('y', String(Math.max(2, selPt.y - 34)));
    selPillBg.setAttribute('width', '72');
    selPillBg.setAttribute('height', '20');
    selPillBg.setAttribute('rx', '4');
    selPillBg.setAttribute('fill', '#171B20');
    selPillBg.setAttribute('stroke', '#E56B25');
    selPillBg.setAttribute('stroke-width', '1.2');
    reticleLayer.appendChild(selPillBg);

    const selPillTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    selPillTxt.setAttribute('id', 'hourly-sel-pill-txt');
    selPillTxt.setAttribute('x', String(Math.max(42, Math.min(width - 42, selPt.x))));
    selPillTxt.setAttribute('y', String(Math.max(16, selPt.y - 20)));
    selPillTxt.setAttribute('fill', '#FDBA74');
    selPillTxt.setAttribute('font-family', 'JetBrains Mono, monospace');
    selPillTxt.setAttribute('font-size', '12');
    selPillTxt.setAttribute('font-weight', '700');
    selPillTxt.setAttribute('text-anchor', 'middle');
    selPillTxt.textContent = `${selPt.timeStr} · ${Math.round(selPt.val)}°`;
    reticleLayer.appendChild(selPillTxt);

    svg.appendChild(reticleLayer);

    // Store geometry for zero-thrash 60fps pointer & keyboard scrubbing
    appState._hourlyChartPoints = points;
    appState._hourlyChartWidth = width;
    if (!svg.dataset.scrubberBound) {
      svg.dataset.scrubberBound = '1';
      let isDragging = false;
      const scrubFromClientX = (clientX) => {
        const pts = appState._hourlyChartPoints;
        if (!pts || !pts.length) return;
        const rect = svg.getBoundingClientRect();
        if (!rect.width) return;
        const relX = ((clientX - rect.left) / rect.width) * (appState._hourlyChartWidth || 1000);
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let k = 0; k < pts.length; k++) {
          const dist = Math.abs(pts[k].x - relX);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = k;
          }
        }
        if (bestIdx !== appState.selectedHourIdx) {
          selectHourIndex(bestIdx, false);
        }
      };

      svg.addEventListener('pointerdown', (e) => {
        isDragging = true;
        scrubFromClientX(e.clientX);
      });
      svg.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' || isDragging) {
          scrubFromClientX(e.clientX);
        }
      });
      window.addEventListener('pointerup', () => { isDragging = false; });
      svg.addEventListener('keydown', (e) => {
        const pts = appState._hourlyChartPoints;
        if (!pts || !pts.length) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectHourIndex(Math.min(pts.length - 1, appState.selectedHourIdx + 1), false);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectHourIndex(Math.max(0, appState.selectedHourIdx - 1), false);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectHourIndex(0, false);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectHourIndex(pts.length - 1, false);
        }
      });
    }

    // Render Interactive Hour Cards
    hourly.forEach((h, idx) => {
      const tVal = isImp ? Math.round((h.tempC * 9 / 5) + 32) : Math.round(h.tempC);
      const cond = getWeatherConditionInfo(h.weatherCode, h.isDay);
      const saf = calculateDualSafetyIndex(h.tempC, h.humidity, h.windKmh, h.isDay, h.uv);
      const timeStr = idx === 0 ? 'NOW' : h.time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
      const overallStatus = hourWalkLevel(h, idx);
      const statusLabel = overallStatus === 'green' ? 'Safe' : overallStatus === 'yellow' ? 'Caution' : 'Alert';
      const isSelected = idx === appState.selectedHourIdx;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `hour-card ${isSelected ? 'is-selected' : ''}`;
      card.dataset.hourIdx = String(idx);
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      card.tabIndex = isSelected ? 0 : -1;
      card.innerHTML = `
        <span class="hour-time">${timeStr}</span>
        <span class="hour-emoji" aria-hidden="true">${cond.emoji}</span>
        <span class="hour-temp">${tVal}°</span>
        <span class="hour-paw-badge ${overallStatus}">${escapeHtml(statusLabel)}</span>
      `;
      card.addEventListener('click', () => {
        playHardwareClick(660);
        selectHourIndex(idx, false);
      });
      el.hourlyScroller.appendChild(card);
    });

    updateHourInspector(hourly[appState.selectedHourIdx] || hourly[0], appState.selectedHourIdx);
  }

  function selectHourIndex(idx, scrollIntoView = false) {
    if (!appState.weather || !appState.weather.hourly[idx]) return;
    appState.selectedHourIdx = idx;

    // Fast O(1) in-place update of SVG reticle & cards (zero DOM rebuild during scrubbing)
    const pts = appState._hourlyChartPoints;
    const p = pts && pts[idx];
    const width = appState._hourlyChartWidth || 1000;
    if (p && el.hourlySvg) {
      const selLevel = hourWalkLevel(p.raw, idx);
      const selColor = selLevel === 'red' ? '#EF4444' : selLevel === 'yellow' ? '#EAB308' : '#22C55E';
      const guide = document.getElementById('hourly-sel-guide');
      const halo = document.getElementById('hourly-sel-halo');
      const dot = document.getElementById('hourly-sel-dot');
      const pillBg = document.getElementById('hourly-sel-pill-bg');
      const pillTxt = document.getElementById('hourly-sel-pill-txt');
      if (guide) {
        guide.setAttribute('x1', String(p.x));
        guide.setAttribute('x2', String(p.x));
      }
      if (halo) {
        halo.setAttribute('cx', String(p.x));
        halo.setAttribute('cy', String(p.y));
      }
      if (dot) {
        dot.setAttribute('cx', String(p.x));
        dot.setAttribute('cy', String(p.y));
        dot.setAttribute('fill', selColor);
      }
      if (pillBg) {
        pillBg.setAttribute('x', String(Math.max(6, Math.min(width - 78, p.x - 36))));
        pillBg.setAttribute('y', String(Math.max(2, p.y - 34)));
      }
      if (pillTxt) {
        pillTxt.setAttribute('x', String(Math.max(42, Math.min(width - 42, p.x))));
        pillTxt.setAttribute('y', String(Math.max(16, p.y - 20)));
        pillTxt.textContent = `${p.timeStr} · ${Math.round(p.val)}°`;
      }
      el.hourlySvg.setAttribute('aria-valuenow', String(idx));
      const ariaLevel = hourWalkLevel(p.raw, idx);
      const ariaWord = ariaLevel === 'red' ? 'Alert' : ariaLevel === 'yellow' ? 'Caution' : p.safety.pawTitle;
      el.hourlySvg.setAttribute('aria-valuetext', `${p.timeStr}, ${Math.round(p.val)} degrees, ${ariaWord}`);
    } else {
      renderHourlyForecast(appState.weather.hourly);
    }

    if (el.hourlyScroller) {
      let activeCard = null;
      el.hourlyScroller.querySelectorAll('.hour-card').forEach(card => {
        const isSel = Number(card.dataset.hourIdx) === idx;
        card.classList.toggle('is-selected', isSel);
        card.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        card.tabIndex = isSel ? 0 : -1;
        if (isSel) activeCard = card;
      });
      // Keep active hour card horizontally visible inside scroller during scrubbing (no page jump)
      if (activeCard && !scrollIntoView) {
        const scroller = el.hourlyScroller;
        const cardLeft = activeCard.offsetLeft;
        const cardRight = cardLeft + activeCard.offsetWidth;
        if (cardLeft < scroller.scrollLeft + 12 || cardRight > scroller.scrollLeft + scroller.clientWidth - 12) {
          scroller.scrollTo({ left: Math.max(0, cardLeft - (scroller.clientWidth - activeCard.offsetWidth) / 2), behavior: 'smooth' });
        }
      }
    }
    updateHourInspector(appState.weather.hourly[idx], idx);

    if (scrollIntoView) {
      const section = document.getElementById('section-hourly');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const targetCard = el.hourlyScroller ? el.hourlyScroller.querySelector(`.hour-card[data-hour-idx="${idx}"]`) : null;
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }

  function updateHourInspector(h, idx) {
    if (!h || !el.inspTime) return;
    const isImp = appState.units === 'imperial';
    const cond = getWeatherConditionInfo(h.weatherCode, h.isDay);
    const saf = calculateDualSafetyIndex(h.tempC, h.humidity, h.windKmh, h.isDay, h.uv);
    const timeStr = idx === 0 ? 'NOW' : h.time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    const windVal = isImp ? Math.round(h.windKmh * 0.621371) : Math.round(h.windKmh);

    el.inspTime.textContent = timeStr;
    const hourLevel = hourWalkLevel(h, idx);
    const hourWord = hourLevel === 'red' ? 'Alert' : hourLevel === 'yellow' ? 'Caution' : saf.pawTitle;
    el.inspCond.textContent = `${cond.emoji} ${cond.label} · ${hourWord}`;
    el.inspAir.textContent = fmtTempC(h.tempC, true);
    el.inspFeels.textContent = fmtTempC(h.feelsC, true);
    el.inspPavement.textContent = `~${fmtTempF(saf.surfaces.asphaltF, true)}`;
    el.inspRain.textContent = `${h.pop}%`;
    el.inspWind.textContent = `${windVal} ${isImp ? 'mph' : 'km/h'}`;
    el.inspUv.textContent = `${h.uv} (${getUvCategory(h.uv)})`;
  }

  function renderWalkWindows(hourly) {
    const petNow = getActiveDog();
    const safetyNow = appState.weather ? calculateDualSafetyIndex(appState.weather.current.tempC, appState.weather.current.humidity, appState.weather.current.windKmh, appState.weather.current.isDay, appState.weather.current.uv, petNow) : null;
    const windowStatus = getCombinedWalkStatus(petNow, safetyNow, appState._lastAllergyResult, appState.weather && appState.weather.current);
    if (windowStatus.blocksGood && windowStatus.level !== 'green') {
      if (el.walkWindowsGrid) el.walkWindowsGrid.innerHTML = '';
      return 'Wait';
    }
    const soonAlert = ((appState._alertFeed && appState._alertFeed.alerts) || []).some((alert) => alertStartsWithin(alert, 60));
    if (soonAlert) {
      if (el.walkWindowsGrid) el.walkWindowsGrid.innerHTML = '';
      return 'Wait';
    }
    const isImp = appState.units === 'imperial';
    el.walkWindowsGrid.innerHTML = '';
    const windows = [];

    hourly.forEach((h, idx) => {
      const saf = calculateDualSafetyIndex(h.tempC, h.humidity, h.windKmh, h.isDay, h.uv);
      const tVal = isImp ? Math.round((h.tempC * 9 / 5) + 32) : Math.round(h.tempC);
      const cond = getWeatherConditionInfo(h.weatherCode, h.isDay);
      const timeLabel = idx === 0 ? 'NOW' : (h.hourLabel || h.time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }));
      const hourLevel = hourWalkLevel(h, idx);
      const isOverallSafe = hourLevel === 'green' && h.pop < 40 && !hourCoveredByAlert(h.time);
      const isModerate = (saf.pawStatus === 'yellow' || h.pop < 55) && saf.heatStatus !== 'red';

      if (isOverallSafe) {
        windows.push({
          idx,
          shortLabel: timeLabel,
          timeStr: `${timeLabel} · ${tVal}° ${cond.emoji}`,
          status: 'best',
          label: 'Ideal Outdoors & Walk'
        });
      } else if (isModerate) {
        windows.push({
          idx,
          shortLabel: timeLabel,
          timeStr: `${timeLabel} · ${tVal}° ${cond.emoji}`,
          status: 'caution',
          label: getWalkWindowCautionLabel(saf, h)
        });
      }
    });

    const displayWindows = windows.slice(0, 5);
    if (displayWindows.length === 0) {
      el.walkWindowsGrid.innerHTML = `
        <div class="window-card caution" style="cursor:default;">
          <span class="window-time">Weather Advisory</span>
          <span class="window-tag">Plan outdoor activities for early morning or evening hours</span>
        </div>
      `;
      return 'Early AM / Evening';
    }

    displayWindows.forEach(w => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `window-card ${w.status}`;
      btn.title = `Jump to ${w.timeStr} in 24-Hour Outlook`;
      btn.innerHTML = `
        <span class="window-time">${escapeHtml(w.timeStr)}</span>
        <span class="window-tag">${escapeHtml(w.label)}</span>
      `;
      btn.addEventListener('click', () => {
        playHardwareClick(720);
        selectHourIndex(w.idx, true);
      });
      el.walkWindowsGrid.appendChild(btn);
    });

    const firstBest = displayWindows.find(w => w.status === 'best') || displayWindows[0];
    appState.bestWalkHourIdx = firstBest ? firstBest.idx : 0;
    return firstBest ? firstBest.shortLabel : 'See 24-Hr';
  }

  // ==========================================================================
  // GEOCODING, REVERSE GPS GEOCODING, UNITS & FAVORITES (WITH UNDO)
  // ==========================================================================
  function closeSearchDropdown() {
    el.searchResults.classList.add('hidden');
    el.locationInput.setAttribute('aria-expanded', 'false');
    el.locationInput.setAttribute('aria-activedescendant', '');
    appState.searchActiveIdx = -1;
  }

  function updateSearchActiveHighlight() {
    const items = el.searchResults.querySelectorAll('.search-result-item[role="option"]');
    items.forEach((item, i) => {
      const isFocused = i === appState.searchActiveIdx;
      item.classList.toggle('is-focused', isFocused);
      item.setAttribute('aria-selected', isFocused ? 'true' : 'false');
      if (isFocused) {
        el.locationInput.setAttribute('aria-activedescendant', item.id);
      }
    });
  }

  function selectSearchLocation(loc) {
    if (!loc) return;
    playHardwareClick(740);
    const matchingSaved = appState.favorites.find(f =>
      f.name === loc.name && Math.abs((f.lat || 0) - loc.latitude) < 0.05 && Math.abs((f.lon || 0) - loc.longitude) < 0.05
    );
    appState.location = matchingSaved ? { ...matchingSaved } : {
      id: 'loc_' + Date.now(),
      label: '',
      name: loc.name,
      state: loc.admin1 || '',
      country: loc.country || '',
      lat: Number(Number(loc.latitude).toFixed(4)),
      lon: Number(Number(loc.longitude).toFixed(4))
    };
    saveJSON('pawcast_location', appState.location);
    appState.needsLocation = false;
    hideFirstRunGate();
    syncEmbeddedStateTag();
    el.locationInput.value = '';
    if (el.clearSearchBtn) el.clearSearchBtn.classList.add('hidden');
    closeSearchDropdown();
    renderFavoriteChips();
    fetchWeatherData(appState.location);
  }

  const US_STATE_ABBR = {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
    CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
    HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
    KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
    MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
    NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
    OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
    SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
    VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
    DC: 'District of Columbia'
  };

  async function queryOpenMeteoGeocoding(rawQuery, count = 6) {
    const trimmed = String(rawQuery || '').trim();
    if (trimmed.length < 2) return [];

    // Parse full-address queries like "San Marcos, TX 78666" or "Austin, TX" (F11)
    let work = trimmed;
    let zipCode = null;
    let stateHint = null;

    const zipMatch = work.match(/\b(\d{5})(?:-\d{4})?\b/);
    if (zipMatch) {
      zipCode = zipMatch[1];
      work = work.replace(zipMatch[0], '').trim();
    }

    const parts = work.split(',').map(p => p.trim()).filter(Boolean);
    let cityQuery = parts[0] || '';
    if (parts.length >= 2) {
      const stateToken = parts[1].replace(/\./g, '').trim();
      const upper = stateToken.toUpperCase();
      stateHint = US_STATE_ABBR[upper] || stateToken;
    } else if (cityQuery) {
      const trailingState = cityQuery.match(/^(.+?)\s+([A-Za-z]{2})$/);
      if (trailingState && US_STATE_ABBR[trailingState[2].toUpperCase()]) {
        cityQuery = trailingState[1].trim();
        stateHint = US_STATE_ABBR[trailingState[2].toUpperCase()];
      }
    }

    const fetchTerm = async (term, limit) => {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=${limit}&language=en&format=json`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data.results) ? data.results : [];
    };

    let results = [];
    if (cityQuery.length >= 2) {
      results = await fetchTerm(cityQuery, stateHint ? 12 : count);
    }
    if ((!results.length || (stateHint && !results.some(r => (r.admin1 || '').toLowerCase() === stateHint.toLowerCase()))) && zipCode) {
      const zipResults = await fetchTerm(zipCode, count);
      if (zipResults.length) {
        results = zipResults.concat(results);
      }
    }
    if (!results.length && trimmed !== cityQuery) {
      results = await fetchTerm(trimmed, count);
    }

    if ((stateHint || zipCode) && results.length) {
      const usOnly = results.filter((r) => /united states|usa/i.test(r.country || ''));
      if (usOnly.length) results = usOnly;
    }
    if (stateHint && results.length) {
      const hintLower = stateHint.toLowerCase();
      results.sort((a, b) => {
        const aMatch = (a.admin1 || '').toLowerCase() === hintLower ? 1 : 0;
        const bMatch = (b.admin1 || '').toLowerCase() === hintLower ? 1 : 0;
        return bMatch - aMatch;
      });
    }

    // Deduplicate by lat/lon
    const seen = new Set();
    return results.filter(r => {
      const key = `${r.name}|${r.admin1 || ''}|${Number(r.latitude).toFixed(2)}|${Number(r.longitude).toFixed(2)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, count);
  }

  async function fetchGeocoding(query) {
    try {
      const results = await queryOpenMeteoGeocoding(query, 6);
      renderGeocodingResults(results);
    } catch (e) {
      console.error('Geocoding error:', e);
    }
  }

  function renderGeocodingResults(results) {
    el.searchResults.innerHTML = '';
    appState.searchResultsData = results;
    appState.searchActiveIdx = -1;

    if (!results.length) {
      const empty = document.createElement('div');
      empty.className = 'search-result-item empty-state';
      empty.textContent = 'No matching cities found — try just the city name or 5-digit ZIP';
      el.searchResults.appendChild(empty);
      el.searchResults.classList.remove('hidden');
      el.locationInput.setAttribute('aria-expanded', 'true');
      return;
    }

    results.forEach((loc, idx) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.id = `search-opt-${idx}`;
      item.setAttribute('role', 'option');
      item.className = 'search-result-item';
      item.setAttribute('aria-selected', 'false');

      const leftSpan = document.createElement('span');
      const strongName = document.createElement('strong');
      strongName.textContent = loc.name || '';
      leftSpan.appendChild(strongName);
      if (loc.admin1) {
        leftSpan.appendChild(document.createTextNode(`, ${loc.admin1}`));
      }

      const rightSpan = document.createElement('span');
      rightSpan.className = 'country';
      rightSpan.textContent = loc.country || '';

      item.appendChild(leftSpan);
      item.appendChild(rightSpan);
      item.addEventListener('click', () => selectSearchLocation(loc));
      el.searchResults.appendChild(item);
    });

    el.searchResults.classList.remove('hidden');
    el.locationInput.setAttribute('aria-expanded', 'true');
  }

  async function reverseGeocodeCoords(lat, lon) {
    try {
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
      if (!res.ok) return null;
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision;
      if (!city) return null;
      const country = data.countryName === 'United States of America (the)' ? 'United States' : (data.countryName || '');
      return {
        name: city,
        state: data.principalSubdivision || '',
        country
      };
    } catch (e) {
      return null;
    }
  }

  function getUserGeolocation() {
    if (!navigator.geolocation) {
      showToast('Location services are not supported by this browser.', { type: 'error' });
      return;
    }
    el.cityName.textContent = 'Finding location...';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const resolved = await reverseGeocodeCoords(lat, lon);
        appState.location = {
          id: 'loc_gps_' + Date.now(),
          label: '',
          name: resolved ? resolved.name : 'Current Location',
          state: resolved ? resolved.state : '',
          country: resolved ? resolved.country : 'GPS',
          lat: Number(lat.toFixed(4)),
          lon: Number(lon.toFixed(4))
        };
        saveJSON('pawcast_location', appState.location);
        appState.needsLocation = false;
        hideFirstRunGate();
        syncEmbeddedStateTag();
        renderFavoriteChips();
        if (!appState.radarMap) initLiveRadarMap();
        fetchWeatherData(appState.location);
        showToast(`Location updated to ${appState.location.name}.`, { type: 'success' });
      },
      (err) => {
        showToast(`Could not access GPS location: ${err.message}`, { type: 'error' });
        if (appState.location) fetchWeatherData(appState.location);
        else showFirstRunGate();
      },
      { timeout: 10000 }
    );
  }

  function updateUIPreferences() {
    const isImp = appState.units === 'imperial';
    el.unitF.classList.toggle('active', isImp);
    el.unitF.setAttribute('aria-checked', isImp ? 'true' : 'false');
    el.unitC.classList.toggle('active', !isImp);
    el.unitC.setAttribute('aria-checked', !isImp ? 'true' : 'false');

    const activeDog = getActiveDog();
    el.profileBtnLabel.textContent = `${activeDog.name} ▾`;
  }

  function setUnits(unit) {
    if (appState.units === unit) return;
    appState.units = unit;
    setStorageString('pawcast_units', unit);
    syncEmbeddedStateTag();
    updateUIPreferences();
    if (appState.weather) renderAllWeatherData(appState.weather);
  }

  function renderFavoriteChips() {
    el.favoriteChips.innerHTML = '';
    appState.favorites.forEach((fav, idx) => {
      const isCurrent = isSameLocation(fav, appState.location);
      const displayName = getLocationDisplayName(fav);
      const group = document.createElement('div');
      group.className = `loc-chip-group ${isCurrent ? 'active' : ''}`;

      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = 'loc-chip-select';
      selectBtn.textContent = displayName;
      selectBtn.title = [fav.label, fav.name, fav.state, fav.country].filter(Boolean).join(' · ');
      selectBtn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      selectBtn.addEventListener('click', () => {
        playHardwareClick(680);
        appState.location = { ...fav };
        appState.needsLocation = false;
        hideFirstRunGate();
        saveJSON('pawcast_location', appState.location);
        if (!appState.radarMap) initLiveRadarMap();
        syncEmbeddedStateTag();
        renderFavoriteChips();
        fetchWeatherData(appState.location);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'chip-edit-btn';
      editBtn.setAttribute('aria-label', `Edit ${displayName}`);
      editBtn.title = `Edit ${displayName}`;
      editBtn.textContent = '✎';
      editBtn.addEventListener('click', () => {
        playHardwareClick(640);
        openLocationModal(fav.id, editBtn);
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'chip-remove-btn';
      removeBtn.setAttribute('aria-label', `Remove ${displayName} from saved cities`);
      removeBtn.title = `Remove ${displayName}`;
      removeBtn.innerHTML = '&times;';
      removeBtn.addEventListener('click', () => {
        playHardwareClick(500);
        removeFavorite(idx);
      });

      group.appendChild(selectBtn);
      group.appendChild(editBtn);
      group.appendChild(removeBtn);
      el.favoriteChips.appendChild(group);
    });
  }

  function addCurrentLocationToFavorites() {
    const loc = appState.location;
    if (!loc) {
      showFirstRunGate();
      return;
    }
    if (appState.favorites.some(f => isSameLocation(f, loc))) {
      showToast(`${getLocationDisplayName(loc)} is already in Saved Cities.`, { type: 'info' });
      return;
    }
    const savedLoc = normalizeLocation({
      ...loc,
      id: loc.id && !appState.favorites.some(f => f.id === loc.id) ? loc.id : ('loc_' + Date.now())
    });
    if (!savedLoc) return;
    appState.favorites.push(savedLoc);
    appState.location = { ...savedLoc };
    saveJSON('pawcast_favorites', appState.favorites);
    saveJSON('pawcast_location', appState.location);
    syncEmbeddedStateTag();
    renderFavoriteChips();
    showToast(`Saved ${getLocationDisplayName(savedLoc)} to quick cities.`, { type: 'success' });
  }

  function removeFavorite(idx) {
    const removed = appState.favorites[idx];
    if (!removed) return;
    appState.favorites.splice(idx, 1);
    saveJSON('pawcast_favorites', appState.favorites);
    syncEmbeddedStateTag();
    renderFavoriteChips();
    if (el.locationModal && !el.locationModal.classList.contains('hidden')) {
      if (appState.favorites.length > 0) {
        populateLocationForm(appState.favorites[0]);
      } else {
        populateLocationFormForNew();
      }
    }

    showToast(`Removed ${getLocationDisplayName(removed)} from Saved Cities.`, {
      type: 'info',
      undoLabel: 'Undo',
      onUndo: () => {
        appState.favorites.splice(Math.min(idx, appState.favorites.length), 0, removed);
        saveJSON('pawcast_favorites', appState.favorites);
        syncEmbeddedStateTag();
        renderFavoriteChips();
        if (el.locationModal && !el.locationModal.classList.contains('hidden')) {
          populateLocationForm(removed);
        }
        showToast(`Restored ${getLocationDisplayName(removed)}.`, { type: 'success' });
      }
    });
  }

  // ==========================================================================
  // SAVED LOCATIONS MANAGER MODAL (CREATE, READ, UPDATE, DELETE)
  // ==========================================================================
  function openLocationModal(targetId, triggerEl) {
    if (!el.locationModal) return;
    appState.locationModalTriggerEl = triggerEl || document.activeElement;
    closeLocLookupDropdown();
    if (el.locLookupInput) el.locLookupInput.value = '';

    if (targetId === 'NEW') {
      populateLocationFormForNew();
    } else if (targetId) {
      const found = appState.favorites.find(f => f.id === targetId);
      if (found) populateLocationForm(found);
      else populateLocationFormForNew();
    } else {
      const currentSaved = appState.favorites.find(f => isSameLocation(f, appState.location)) || appState.favorites[0];
      if (currentSaved) populateLocationForm(currentSaved);
      else populateLocationFormForNew();
    }

    el.locationModal.classList.remove('hidden');
    el.locationModal.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true);
    if (el.locLabelInput) el.locLabelInput.focus();
  }

  function closeLocationModal() {
    if (!el.locationModal) return;
    closeLocLookupDropdown();
    el.locationModal.classList.add('hidden');
    el.locationModal.setAttribute('aria-hidden', 'true');
    if (!getActiveModalEl()) setBackgroundInert(false);
    const restoreTarget = appState.locationModalTriggerEl || el.manageLocationsBtn;
    if (restoreTarget && typeof restoreTarget.focus === 'function') {
      restoreTarget.focus();
    }
  }

  function renderModalLocationList(editingId) {
    if (!el.modalLocationList) return;
    el.modalLocationList.innerHTML = '';

    if (appState.favorites.length === 0) {
      const emptyNote = document.createElement('span');
      emptyNote.className = 'mono-label';
      emptyNote.textContent = 'No saved locations yet. Add one below.';
      el.modalLocationList.appendChild(emptyNote);
      return;
    }

    appState.favorites.forEach(fav => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `dog-chip ${fav.id === editingId ? 'active' : ''}`;
      chip.textContent = `📍 ${getLocationDisplayName(fav)}`;
      chip.title = [fav.name, fav.state, fav.country].filter(Boolean).join(', ');
      chip.addEventListener('click', () => {
        playHardwareClick(660);
        populateLocationForm(fav);
      });
      el.modalLocationList.appendChild(chip);
    });
  }

  function populateLocationForm(loc) {
    if (!loc) return;
    el.locIdInput.value = loc.id || '';
    el.locLabelInput.value = loc.label || '';
    el.locNameInput.value = loc.name || '';
    el.locStateInput.value = loc.state || '';
    el.locCountryInput.value = loc.country || '';
    el.locLatInput.value = typeof loc.lat === 'number' ? loc.lat : '';
    el.locLonInput.value = typeof loc.lon === 'number' ? loc.lon : '';
    if (el.locSetActiveCheckbox) el.locSetActiveCheckbox.checked = true;
    if (el.deleteLocationBtn) {
      el.deleteLocationBtn.style.display = 'inline-flex';
      el.deleteLocationBtn.disabled = false;
      el.deleteLocationBtn.title = `Remove ${getLocationDisplayName(loc)} from saved locations`;
    }
    renderModalLocationList(loc.id);
  }

  function populateLocationFormForNew() {
    el.locIdInput.value = '';
    el.locLabelInput.value = '';
    el.locNameInput.value = '';
    el.locStateInput.value = '';
    el.locCountryInput.value = '';
    el.locLatInput.value = '';
    el.locLonInput.value = '';
    if (el.locLookupInput) el.locLookupInput.value = '';
    closeLocLookupDropdown();
    if (el.locSetActiveCheckbox) el.locSetActiveCheckbox.checked = true;
    if (el.deleteLocationBtn) {
      el.deleteLocationBtn.style.display = 'none';
    }
    renderModalLocationList('');
    if (el.locLookupInput) el.locLookupInput.focus();
  }

  function handleSaveLocation(e) {
    e.preventDefault();
    playHardwareClick(860);

    const existingId = el.locIdInput.value;
    const latNum = parseFloat(el.locLatInput.value);
    const lonNum = parseFloat(el.locLonInput.value);
    const nameVal = el.locNameInput.value.trim();

    if (!nameVal) {
      showToast('Please enter a city or place name.', { type: 'error' });
      el.locNameInput.focus();
      return;
    }
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90 || !Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      showToast('Please enter valid Latitude (-90 to 90) and Longitude (-180 to 180).', { type: 'error' });
      el.locLatInput.focus();
      return;
    }

    const updatedLoc = normalizeLocation({
      id: existingId || ('loc_' + Date.now()),
      label: el.locLabelInput.value.trim(),
      name: nameVal,
      state: el.locStateInput.value.trim(),
      country: el.locCountryInput.value.trim(),
      lat: latNum,
      lon: lonNum
    });

    const idx = appState.favorites.findIndex(f => f.id === existingId);
    const isNew = idx < 0;
    const wasActive = !isNew && isSameLocation(appState.favorites[idx], appState.location);

    if (!isNew) {
      appState.favorites[idx] = updatedLoc;
    } else {
      appState.favorites.push(updatedLoc);
    }

    saveJSON('pawcast_favorites', appState.favorites);

    const shouldActivate = (el.locSetActiveCheckbox && el.locSetActiveCheckbox.checked) || wasActive;
    if (shouldActivate) {
      appState.location = { ...updatedLoc };
      appState.needsLocation = false;
      hideFirstRunGate();
      saveJSON('pawcast_location', appState.location);
      if (!appState.radarMap) initLiveRadarMap();
    }

    syncEmbeddedStateTag();
    renderFavoriteChips();
    closeLocationModal();

    if (shouldActivate) {
      fetchWeatherData(appState.location);
    }
    showToast(`${isNew ? 'Added' : 'Updated'} saved location: ${getLocationDisplayName(updatedLoc)}.`, { type: 'success' });
  }

  function handleDeleteLocationFromModal() {
    const targetId = el.locIdInput.value;
    if (!targetId) return;
    const idx = appState.favorites.findIndex(f => f.id === targetId);
    if (idx < 0) return;
    playHardwareClick(440);
    removeFavorite(idx);
  }

  function closeLocLookupDropdown() {
    if (!el.locLookupResults) return;
    el.locLookupResults.classList.add('hidden');
    el.locLookupResults.innerHTML = '';
    appState.locLookupResultsData = [];
  }

  async function fetchLocationLookup(query) {
    try {
      const results = await queryOpenMeteoGeocoding(query, 5);
      appState.locLookupResultsData = results;
      el.locLookupResults.innerHTML = '';

      if (!results.length) {
        const empty = document.createElement('div');
        empty.className = 'search-result-item empty-state';
        empty.textContent = 'No matching cities found — try just the city or 5-digit ZIP';
        el.locLookupResults.appendChild(empty);
        el.locLookupResults.classList.remove('hidden');
        return;
      }

      results.forEach((loc) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'search-result-item';
        const leftSpan = document.createElement('span');
        const strongName = document.createElement('strong');
        strongName.textContent = loc.name || '';
        leftSpan.appendChild(strongName);
        if (loc.admin1) leftSpan.appendChild(document.createTextNode(`, ${loc.admin1}`));
        const rightSpan = document.createElement('span');
        rightSpan.className = 'country';
        rightSpan.textContent = loc.country || '';
        btn.appendChild(leftSpan);
        btn.appendChild(rightSpan);
        btn.addEventListener('click', () => {
          playHardwareClick(720);
          el.locNameInput.value = loc.name || '';
          el.locStateInput.value = loc.admin1 || '';
          el.locCountryInput.value = loc.country || '';
          el.locLatInput.value = Number(loc.latitude).toFixed(4);
          el.locLonInput.value = Number(loc.longitude).toFixed(4);
          el.locLookupInput.value = '';
          closeLocLookupDropdown();
          el.locLabelInput.focus();
        });
        el.locLookupResults.appendChild(btn);
      });

      el.locLookupResults.classList.remove('hidden');
    } catch (e) {
      console.error('Location lookup error:', e);
    }
  }

  function useGpsForLocationModal() {
    if (!navigator.geolocation) {
      showToast('Location services are not supported by this browser.', { type: 'error' });
      return;
    }
    if (el.locUseGpsBtn) el.locUseGpsBtn.textContent = 'Locating…';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const resolved = await reverseGeocodeCoords(lat, lon);
        el.locNameInput.value = resolved ? resolved.name : 'Current Location';
        el.locStateInput.value = resolved ? resolved.state : '';
        el.locCountryInput.value = resolved ? resolved.country : 'GPS';
        el.locLatInput.value = lat;
        el.locLonInput.value = lon;
        if (el.locUseGpsBtn) el.locUseGpsBtn.textContent = 'Use GPS';
        showToast('Filled coordinates from your current GPS location.', { type: 'success' });
      },
      (err) => {
        if (el.locUseGpsBtn) el.locUseGpsBtn.textContent = 'Use GPS';
        showToast(`Could not access GPS: ${err.message}`, { type: 'error' });
      },
      { timeout: 10000 }
    );
  }

  // ==========================================================================
  // WEATHER HELPERS
  // ==========================================================================
  function getWeatherConditionInfo(code, isDay = true) {
    if (code === 0) return { label: 'Clear sky', emoji: isDay ? '☀️' : '🌙', detail: 'Clear skies', theme: 'sunny' };
    if (code === 1 || code === 2) return { label: 'Partly cloudy', emoji: isDay ? '⛅' : '☁️', detail: 'Some clouds', theme: 'sunny' };
    if (code === 3) return { label: 'Overcast', emoji: '☁️', detail: 'Full cloud cover', theme: 'rainy' };
    if (code >= 45 && code <= 48) return { label: 'Fog', emoji: '🌫️', detail: 'Low visibility', theme: 'rainy' };
    if (code >= 51 && code <= 67) return { label: 'Rain', emoji: '🌧️', detail: 'Wet pavement; expect slippery ground.', theme: 'rainy' };
    if (code >= 71 && code <= 77) return { label: 'Snow', emoji: '❄️', detail: 'Snow and possible ice', theme: 'snowy' };
    if (code >= 80 && code <= 82) return { label: 'Showers', emoji: '🌦️', detail: 'Passing rain showers', theme: 'rainy' };
    if (code >= 85 && code <= 86) return { label: 'Snow Squalls', emoji: '🌨️', detail: 'Heavy frozen accumulation', theme: 'snowy' };
    if (code >= 95) return { label: 'Electrical Storm', emoji: '🌩️', detail: 'Lightning hazard & acoustic startle trigger for canines', theme: 'rainy' };
    return { label: 'Fair Conditions', emoji: '🌤️', detail: 'Nominal atmospheric state', theme: 'default' };
  }

  function degToCompass(num) {
    const val = Math.floor((num / 22.5) + 0.5);
    const arr = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return arr[val % 16] || 'N';
  }

  function getUvCategory(uv) {
    if (uv <= 2) return 'Low';
    if (uv <= 5) return 'Mod';
    if (uv <= 7) return 'High';
    if (uv <= 10) return 'V.High';
    return 'Extrm';
  }

  function nwsConditionToCode(desc) {
    if (!desc) return 0;
    const lower = desc.toLowerCase();
    if (lower.includes('thunder')) return 95;
    if (lower.includes('snow')) return 71;
    if (lower.includes('rain') || lower.includes('shower')) return 61;
    if (lower.includes('cloud')) return 2;
    return 0;
  }

  function parseWindSpeedKmh(windStr) {
    if (!windStr) return 10;
    const match = windStr.match(/\d+/);
    const mph = match ? parseInt(match[0], 10) : 6;
    return Math.round(mph * 1.60934);
  }

  function buildDailyFromHourly(hourly) {
    const map = {};
    hourly.forEach(h => {
      const key = h.time.toLocaleDateString('en-CA');
      if (!map[key]) {
        map[key] = {
          date: new Date(key + 'T12:00:00'),
          maxTempC: h.tempC,
          minTempC: h.tempC,
          weatherCode: h.weatherCode,
          pop: h.pop || 0,
          maxWindKmh: h.windKmh || 10,
          uv: h.uv || 0
        };
      } else {
        map[key].maxTempC = Math.max(map[key].maxTempC, h.tempC);
        map[key].minTempC = Math.min(map[key].minTempC, h.tempC);
        map[key].pop = Math.max(map[key].pop, h.pop || 0);
        map[key].maxWindKmh = Math.max(map[key].maxWindKmh, h.windKmh || 10);
        map[key].uv = Math.max(map[key].uv, h.uv || 0);
      }
    });
    return Object.values(map).slice(0, 7);
  }

  function formatSunTimes(sunriseIso, sunsetIso) {
    if (!sunriseIso || !sunsetIso) return '—';
    try {
      const fmtIsoWallClock = (iso) => {
        const m = String(iso).match(/T(\d{2}):(\d{2})/);
        if (m) {
          const h = parseInt(m[1], 10);
          const min = m[2];
          return `${h % 12 || 12}:${min}${h < 12 ? 'a' : 'p'}`;
        }
        const dt = new Date(iso);
        if (isNaN(dt.getTime())) return '—';
        const h = dt.getHours();
        const min = dt.getMinutes();
        return `${h % 12 || 12}:${min < 10 ? '0' : ''}${min}${h < 12 ? 'a' : 'p'}`;
      };
      return `${fmtIsoWallClock(sunriseIso)} / ${fmtIsoWallClock(sunsetIso)}`;
    } catch (e) {
      return '—';
    }
  }

  function getLunarPhase(date = new Date()) {
    const lp = 2551443;
    const newMoonRef = new Date(Date.UTC(1970, 0, 7, 20, 35, 0));
    const phase = ((date.getTime() - newMoonRef.getTime()) / 1000) % lp;
    const ageDays = Math.floor(phase / 86400);

    if (ageDays < 2) return '🌑 New Moon';
    if (ageDays < 7) return '🌒 Waxing Crescent';
    if (ageDays < 9) return '🌓 First Quarter';
    if (ageDays < 14) return '🌔 Waxing Gibbous';
    if (ageDays < 16) return '🌕 Full Moon';
    if (ageDays < 21) return '🌖 Waning Gibbous';
    if (ageDays < 23) return '🌗 Last Quarter';
    return '🌘 Waning Crescent';
  }

  // ==========================================================================
  // AVIATION METEOROLOGY: LOCAL D-ATIS, METAR & VHF AUDIO READOUT
  // ==========================================================================
  const ICAO_PHONETIC = {
    A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
    G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
    M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
    S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
    Y: 'Yankee', Z: 'Zulu'
  };

  function formatAtisForSpeech(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    return rawText
      .replace(/\bINFO\s+([A-Z])\b/g, (_, l) => `Information ${ICAO_PHONETIC[l] || l}`)
      .replace(/\b(\d{4})Z\b/g, '$1 Zulu')
      .replace(/\b(\d{3})(\d{2})(?:G(\d{2}))?KT\b/g, (_, dir, spd, gst) =>
        `wind ${dir} at ${parseInt(spd, 10)} knots${gst ? `, gusting ${parseInt(gst, 10)}` : ''}`
      )
      .replace(/\b(\d+)SM\b/g, '$1 statute miles visibility')
      .replace(/\bA(\d)(\d)(\d)(\d)\b/g, 'altimeter $1 $2 $3 $4')
      .replace(/\bRWY\b/g, 'Runway')
      .replace(/\bAPCH\b/g, 'Approach')
      .replace(/\bAPCHS\b/g, 'Approaches')
      .replace(/\bEXPC\b/g, 'Expect')
      .replace(/\bSIMUL\b/g, 'Simultaneous')
      .replace(/\bCLR\b/g, 'sky clear')
      .replace(/\bFEW(\d{3})\b/g, 'few clouds at $1 hundred feet')
      .replace(/\bSCT(\d{3})\b/g, 'scattered clouds at $1 hundred feet')
      .replace(/\bBKN(\d{3})\b/g, 'broken clouds at $1 hundred feet')
      .replace(/\bOVC(\d{3})\b/g, 'overcast at $1 hundred feet')
      .replace(/\bAVBL\b/g, 'available')
      .replace(/\bCTC\b/g, 'contact')
      .replace(/\bADVS\b/g, 'advise')
      .replace(/\bDEP\b/g, 'departure')
      .replace(/\bARR\b/g, 'arrival')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function playVhfSquelchBurst() {
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const dur = 0.14;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.65));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1650, now);
      bp.Q.setValueAtTime(1.8, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (_) { /* ignore audio errors */ }
  }

  function stopAtisSpeechReadout() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    appState._atisSpeaking = false;
    if (el.atisSpeakBtn) {
      el.atisSpeakBtn.classList.remove('is-speaking');
      el.atisSpeakBtn.setAttribute('aria-pressed', 'false');
    }
    if (el.atisSpeakIcon) el.atisSpeakIcon.textContent = '▶';
    if (el.atisSpeakLabel) el.atisSpeakLabel.textContent = 'Play VHF Readout';
  }

  function toggleAtisSpeechReadout() {
    if (appState._atisSpeaking) {
      stopAtisSpeechReadout();
      playVhfSquelchBurst();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Browser speech synthesis is unavailable on this device.', { type: 'info' });
      return;
    }
    const raw = appState._atisSpeakText || '';
    if (!raw) {
      showToast('No ATIS or METAR broadcast loaded yet.', { type: 'info' });
      return;
    }
    const spoken = formatAtisForSpeech(raw);
    window.speechSynthesis.cancel();
    playVhfSquelchBurst();

    const utter = new SpeechSynthesisUtterance(spoken);
    utter.rate = 1.02;
    utter.pitch = 0.92;
    utter.onstart = () => {
      appState._atisSpeaking = true;
      if (el.atisSpeakBtn) {
        el.atisSpeakBtn.classList.add('is-speaking');
        el.atisSpeakBtn.setAttribute('aria-pressed', 'true');
      }
      if (el.atisSpeakIcon) el.atisSpeakIcon.textContent = '⏹';
      if (el.atisSpeakLabel) el.atisSpeakLabel.textContent = 'Stop VHF Readout';
    };
    utter.onend = () => {
      playVhfSquelchBurst();
      stopAtisSpeechReadout();
    };
    utter.onerror = () => stopAtisSpeechReadout();
    window.speechSynthesis.speak(utter);
  }

  const PAWCAST_VERSION = 'v6.1.2';

  // ==========================================================================
  // OFFICIAL NOAA NWS ACTIVE WEATHER ALERTS TICKER (Pass 10 Lateral Leap)
  // ==========================================================================
  function parseNwsAlerts(rawFeatureCollection, nowMs = Date.now()) {
    if (!rawFeatureCollection || !Array.isArray(rawFeatureCollection.features)) return [];
    const sevRank = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1, Unknown: 0 };
    const seen = new Set();
    const out = [];

    for (const feat of rawFeatureCollection.features) {
      const p = feat && feat.properties;
      if (!p || !p.event) continue;
      if (p.status && p.status !== 'Actual') continue;
      const endStamp = p.ends || p.expires;
      const endMs = endStamp ? new Date(endStamp).getTime() : NaN;
      if (!Number.isNaN(endMs) && endMs < nowMs) continue;

      const dedupeKey = `${p.event}|${p.headline || ''}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const severity = p.severity || 'Unknown';
      out.push({
        event: p.event,
        severity,
        rank: sevRank[severity] ?? 0,
        headline: p.headline || p.event,
        description: (p.description || '').trim(),
        instruction: (p.instruction || '').trim(),
        onset: p.onset || p.effective || null,
        ends: p.ends || null,
        expires: p.expires || null
      });
    }

    out.sort((a, b) => b.rank - a.rank);
    return out;
  }

  function alertLocationKey(loc) {
    if (!loc || typeof loc.lat !== 'number' || typeof loc.lon !== 'number') return '';
    return `${loc.lat.toFixed(4)},${loc.lon.toFixed(4)}`;
  }

  function isLikelyUsLocation(loc) {
    return !!(loc && loc.lat >= 18 && loc.lat <= 72 && loc.lon >= -170 && loc.lon <= -65);
  }

  function setAlertFeed(state, alerts, loc) {
    appState._alertFeed = {
      state,
      alerts: Array.isArray(alerts) ? alerts : [],
      locationKey: alertLocationKey(loc),
      lastKnownAt: state === 'ready' ? Date.now() : (appState._alertFeed && appState._alertFeed.locationKey === alertLocationKey(loc) ? appState._alertFeed.lastKnownAt : null)
    };
    appState._activeNwsAlerts = appState._alertFeed.alerts;
  }

  function alertIsInEffect(alert, nowMs = Date.now()) {
    if (!alert) return false;
    const onset = alert.onset ? new Date(alert.onset).getTime() : NaN;
    const end = alert.ends || alert.expires;
    const endMs = end ? new Date(end).getTime() : NaN;
    if (!Number.isNaN(onset) && onset > nowMs) return false;
    if (!Number.isNaN(endMs) && endMs <= nowMs) return false;
    return true;
  }

  function alertStartsLater(alert, nowMs = Date.now()) {
    if (!alert || !alert.onset) return false;
    const onset = new Date(alert.onset).getTime();
    return !Number.isNaN(onset) && onset > nowMs;
  }

  function alertUpcomingActionFor(eventName, petName, rank = 3) {
    const event = String(eventName || '');
    if (/\bwatch\b/i.test(event)) return `Stay close to home with ${petName} and be ready to go inside`;
    if (rank >= 3 || /\b(tornado|hurricane|typhoon|tsunami)\b/i.test(event) || /\bsevere thunderstorm\b/i.test(event)) {
      return 'Be inside before then';
    }
    if (/\b(heat|hot)\b/i.test(event)) return `Keep ${petName}'s walk short and shaded, and bring water`;
    if (/\b(cold|freeze|frost|wind chill|winter|blizzard|snow|ice|icy)\b/i.test(event)) return `Watch for ice and wipe ${petName}'s paws after the walk`;
    if (/\bflood\b/i.test(event)) return `Keep ${petName} away from flood water`;
    if (/\bwind\b/i.test(event)) return `Limit time outside with ${petName} and watch the wind`;
    return `Check conditions before walking ${petName}`;
  }

  function alertStartsWithin(alert, minutes, nowMs = Date.now()) {
    if (!alertStartsLater(alert, nowMs)) return false;
    const onset = new Date(alert.onset).getTime();
    return onset - nowMs <= minutes * 60000;
  }

  function alertOverlapsWalk(alert, durationMins, nowMs = Date.now()) {
    if (!alert) return false;
    const onset = alert.onset ? new Date(alert.onset).getTime() : nowMs;
    const endStamp = alert.ends || alert.expires;
    const end = endStamp ? new Date(endStamp).getTime() : (Number.isNaN(onset) ? nowMs : onset) + 3600000;
    const walkEnd = nowMs + durationMins * 60000;
    if (Number.isNaN(onset) || Number.isNaN(end)) return alertIsInEffect(alert, nowMs);
    if (end <= nowMs || onset >= walkEnd) return false;
    return onset < walkEnd && end > nowMs;
  }

  function walkDurationAlertLevel(durationMins, nowMs = Date.now(), feed = null) {
    feed = feed || appState._alertFeed || { state: 'ready', alerts: [] };
    const alerts = Array.isArray(feed.alerts) ? feed.alerts : [];
    let level = 'green';
    let alert = null;
    alerts.forEach((item) => {
      if (!alertOverlapsWalk(item, durationMins, nowMs)) return;
      const next = item.rank >= 3 ? 'red' : 'yellow';
      if (levelRank(next) > levelRank(level)) {
        level = next;
        alert = item;
      }
    });
    const soon = alerts.some((item) => alertStartsWithin(item, 60, nowMs));
    return { level, alert, carefree: level === 'green' && !soon };
  }

  function alertActionFor(eventName, petName, rank = 3) {
    const event = String(eventName || '');
    const watch = /\bwatch\b/i.test(event);
    if (watch) return `Stay close to home with ${petName} and be ready to go inside`;
    if (/\b(tornado|hurricane|typhoon|tsunami)\b/i.test(event) || /\bsevere thunderstorm\b/i.test(event)) {
      return `Keep ${petName} inside`;
    }
    if (/\b(heat|hot)\b/i.test(event)) {
      return rank >= 3
        ? `Keep ${petName} inside or in shade, and offer water`
        : `Keep ${petName}'s walk short and shaded, and bring water`;
    }
    if (/\b(cold|freeze|frost|wind chill|winter|blizzard|snow|ice|icy)\b/i.test(event)) {
      return rank >= 3
        ? `Keep ${petName} inside and watch for ice`
        : `Watch for ice and wipe ${petName}'s paws after the walk`;
    }
    if (/\bflood\b/i.test(event)) return `Keep ${petName} away from flood water`;
    if (/\bwind\b/i.test(event)) {
      return rank >= 3 ? `Keep ${petName} inside` : `Limit time outside with ${petName} and watch the wind`;
    }
    return rank >= 3 ? `Keep ${petName} inside` : `Check conditions before walking ${petName}`;
  }

  function formatAlertWhen(onsetIso, nowMs = Date.now()) {
    const onset = new Date(onsetIso);
    if (Number.isNaN(onset.getTime())) return 'later';
    const time = onset.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const now = new Date(nowMs);
    const sameDay = onset.getFullYear() === now.getFullYear() && onset.getMonth() === now.getMonth() && onset.getDate() === now.getDate();
    if (sameDay) return time;
    const day = onset.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return `${day} at ${time}`;
  }

  function levelRank(level) {
    if (level === 'red') return 3;
    if (level === 'yellow') return 2;
    if (level === 'unknown') return 1;
    return 0;
  }

  function getAlertWalkOverride(pet, nowMs = Date.now(), feed = null) {
    feed = feed || appState._alertFeed || { state: 'loading', alerts: [] };
    const name = pet && pet.name ? pet.name : 'your dog';
    const alerts = Array.isArray(feed.alerts) ? feed.alerts : [];
    const current = alerts.filter((alert) => alertIsInEffect(alert, nowMs)).sort((a, b) => b.rank - a.rank);
    const upcoming = alerts.filter((alert) => alertStartsLater(alert, nowMs)).sort((a, b) => b.rank - a.rank);
    const top = current[0];
    const lastKnown = feed.state === 'unavailable' && feed.lastKnownAt
      ? `Last known ${new Date(feed.lastKnownAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
      : '';

    if (top) {
      const action = alertActionFor(top.event, name, top.rank);
      const level = top.rank >= 3 ? 'red' : 'yellow';
      let headline = `${top.event} · ${action}`;
      if (feed.state === 'unavailable') headline += ` · ${lastKnown} · Weather alerts unavailable`;
      else if (feed.state === 'refreshing' || feed.state === 'loading') headline += ' · Refreshing alerts';
      return { level, blocksGood: true, headline, charlie: /\b(heat|hot)\b/i.test(top.event) ? 'heat' : null, alert: top };
    }

    if (feed.state === 'loading' || feed.state === 'refreshing') {
      return { level: 'unknown', blocksGood: true, headline: 'Checking official alerts…', charlie: null };
    }
    if (feed.state === 'unavailable') {
      return { level: 'unknown', blocksGood: true, headline: `Weather alerts unavailable · Do not assume it is safe to walk ${name}`, charlie: null };
    }
    const soon = upcoming.filter((alert) => alertStartsWithin(alert, 60, nowMs)).sort((a, b) => b.rank - a.rank || new Date(a.onset) - new Date(b.onset));
    if (soon[0]) {
      const next = soon[0];
      const level = next.rank >= 3 ? 'red' : 'yellow';
      return {
        level,
        blocksGood: true,
        headline: `${next.event} starts ${formatAlertWhen(next.onset, nowMs)} · ${alertUpcomingActionFor(next.event, name, next.rank)}`,
        charlie: null,
        alert: next,
        imminent: true
      };
    }
    if (upcoming[0]) {
      return {
        level: 'green',
        blocksGood: false,
        headline: '',
        note: `${upcoming[0].event} starts ${formatAlertWhen(upcoming[0].onset, nowMs)} · Not in effect yet`,
        charlie: undefined,
        alert: upcoming[0],
        future: true
      };
    }
    if (feed.state === 'unsupported') {
      return { level: 'note', blocksGood: false, headline: '', note: 'Official alerts are not covered for this location', charlie: undefined };
    }
    return null;
  }

  function forecastWalkLevel(safety, allergyResult, cur) {
    if (!safety) return 'unknown';
    const code = cur && typeof cur.weatherCode === 'number' ? cur.weatherCode : 0;
    const pop = cur && typeof cur.pop === 'number' ? cur.pop : 0;
    const aqi = allergyResult && allergyResult.profile ? allergyResult.profile.usAqi : null;
    if (code >= 95 || (aqi !== null && aqi >= 151) || safety.surfaces.asphaltF >= 125 || safety.tempF < 20 || safety.heatStatus === 'red' || safety.pawStatus === 'red') return 'red';
    if ((aqi !== null && aqi >= 101) || safety.surfaces.asphaltF >= 105 || safety.tempF < 32 || safety.heatStatus === 'yellow' || safety.pawStatus === 'yellow' || pop >= 50 || (code >= 51 && code <= 82)) return 'yellow';
    return 'green';
  }

  function forecastWalkMessage(pet, safety, allergyResult, cur) {
    if (!pet || !safety) return 'No data · Walk conditions unavailable';
    const pav = fmtTempF(safety.surfaces.asphaltF, true);
    const air = fmtTempF(safety.tempF, true);
    const aqi = allergyResult && allergyResult.profile ? allergyResult.profile.usAqi : null;
    const aqiMissing = !(allergyResult && allergyResult.profile && allergyResult.profile.hasLiveAqi);
    const code = cur && typeof cur.weatherCode === 'number' ? cur.weatherCode : 0;
    const pop = cur && typeof cur.pop === 'number' ? cur.pop : 0;
    if (code >= 95) return `Storm nearby · Keep ${pet.name} inside until it passes`;
    if (safety.surfaces.asphaltF >= 125) return `Too hot to walk ${pet.name} · Pavement ~${pav} (est.). Use grass or shade.`;
    if (safety.tempF < 20) return `Too cold to walk ${pet.name} · Air ${air}. Use booties and keep it short.`;
    if (safety.heatStatus === 'red') return `Too hot for ${pet.name} · Air ${air}. Keep the walk short, shaded, and bring water.`;
    if (safety.pawStatus === 'red') return `Unsafe ground for ${pet.name} · Pavement ~${pav} (est.). Stay off the pavement.`;
    if (aqi !== null && aqi >= 101) return `Air is unhealthy for ${pet.name} · AQI ${aqi}. Keep the walk short.`;
    if (safety.surfaces.asphaltF >= 105) return `Pavement is warm for ${pet.name} · ~${pav} (est.). Walk on grass.`;
    if (safety.tempF < 32) return `Cold ground for ${pet.name} · Air ${air}. Wipe paws after the walk.`;
    if (safety.heatStatus === 'yellow') return `Warm for ${pet.name} · Air ${air}. Bring water.`;
    if (pop >= 50 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return `Rain for ${pet.name} · ${pop}% chance. Expect wet paws.`;
    return aqiMissing
      ? `Good to walk ${pet.name} · Pavement ~${pav} (est.) · Air quality unavailable`
      : `Good to walk ${pet.name} · Pavement ~${pav} (est.)`;
  }

  function getCombinedWalkStatus(pet, safety, allergyResult, cur, feed = null, nowMs = Date.now()) {
    const alert = getAlertWalkOverride(pet, nowMs, feed);
    const forecastLevel = forecastWalkLevel(safety, allergyResult, cur);
    const forecastMsg = forecastWalkMessage(pet, safety, allergyResult, cur);
    if (!alert) {
      return { level: forecastLevel, headline: forecastMsg, blocksGood: forecastLevel !== 'green', charlie: undefined };
    }
    if (alert.future || (alert.note && !alert.blocksGood)) {
      const headline = forecastLevel === 'green' || forecastLevel === 'unknown'
        ? `${forecastMsg} · ${alert.note}`
        : `${forecastMsg} · ${alert.note}`;
      return { level: forecastLevel === 'unknown' ? 'green' : forecastLevel, headline, blocksGood: forecastLevel === 'red' || forecastLevel === 'yellow', charlie: undefined, note: alert.note };
    }
    const alertLevel = alert.level === 'unknown' ? 'yellow' : alert.level;
    const level = levelRank(forecastLevel) >= levelRank(alertLevel) ? forecastLevel : alertLevel;
    let headline;
    if (alert.blocksGood && levelRank(forecastLevel) > levelRank(alertLevel)) {
      headline = `${forecastMsg} ${alert.headline}`;
    } else if (alert.blocksGood && levelRank(forecastLevel) === levelRank(alertLevel) && forecastLevel === 'red' && alert.alert && alert.alert.rank >= 3) {
      headline = `${alert.headline} Also: ${forecastMsg}`;
    } else if (alert.blocksGood) {
      headline = forecastLevel === 'red' || forecastLevel === 'yellow'
        ? `${alert.headline} Also: ${forecastMsg}`
        : alert.headline;
    } else {
      headline = forecastMsg;
    }
    return {
      level: level === 'unknown' ? 'yellow' : level,
      headline,
      blocksGood: alert.blocksGood || forecastLevel === 'red' || forecastLevel === 'yellow',
      charlie: alert.blocksGood ? alert.charlie : undefined,
      alert
    };
  }

  function scheduleAlertExpiryCheck() {
    if (appState._alertExpiryTimer) clearTimeout(appState._alertExpiryTimer);
    const alerts = (appState._alertFeed && appState._alertFeed.alerts) || [];
    const now = Date.now();
    let next = Infinity;
    alerts.forEach((alert) => {
      [alert.onset, alert.ends, alert.expires].forEach((stamp) => {
        const ms = stamp ? new Date(stamp).getTime() : NaN;
        if (!Number.isNaN(ms) && ms > now && ms < next) next = ms;
      });
      const onset = alert.onset ? new Date(alert.onset).getTime() : NaN;
      if (!Number.isNaN(onset)) {
        [60, 30, 15].forEach((mins) => {
          const mark = onset - mins * 60000;
          if (mark > now && mark < next) next = mark;
        });
      }
    });
    if (!Number.isFinite(next)) return;
    appState._alertExpiryTimer = setTimeout(() => {
      if (appState._alertFeed && appState._alertFeed.state === 'ready') {
        const kept = appState._alertFeed.alerts.filter((alert) => alertIsInEffect(alert) || alertStartsLater(alert));
        setAlertFeed('ready', kept, appState.location);
        renderNwsAlerts(kept);
        refreshWalkDisplaysForAlerts();
        scheduleAlertExpiryCheck();
      }
    }, Math.min(Math.max(250, next - now + 250), 2147483647));
  }

  function refreshWalkDisplaysForAlerts() {
    if (appState.weather) renderAllWeatherData(appState.weather);
  }

  async function loadNwsActiveAlerts(loc) {
    if (!loc) return;
    if (appState._alertsAbortController) {
      try { appState._alertsAbortController.abort(); } catch (_) { /* ignore */ }
    }
    const reqId = (appState._alertsReqSeq = (appState._alertsReqSeq || 0) + 1);
    const samePlace = appState._alertFeed && appState._alertFeed.locationKey === alertLocationKey(loc);
    const kept = samePlace
      ? (appState._alertFeed.alerts || []).filter((alert) => alertIsInEffect(alert) || alertStartsLater(alert))
      : [];
    setAlertFeed(kept.length ? 'refreshing' : 'loading', kept, loc);
    renderNwsAlerts(kept);
    refreshWalkDisplaysForAlerts();

    if (!isLikelyUsLocation(loc)) {
      if (reqId !== appState._alertsReqSeq) return;
      setAlertFeed('unsupported', [], loc);
      renderNwsAlerts([]);
      refreshWalkDisplaysForAlerts();
      return;
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    appState._alertsAbortController = ctrl;
    const timeout = setTimeout(() => { if (ctrl) ctrl.abort(); }, 8000);

    try {
      const url = `https://api.weather.gov/alerts/active?point=${loc.lat.toFixed(4)},${loc.lon.toFixed(4)}`;
      const opts = { headers: { 'User-Agent': 'PawCastFieldStation/6.0' } };
      if (ctrl) opts.signal = ctrl.signal;
      const res = await fetch(url, opts);
      if (reqId !== appState._alertsReqSeq) return;
      if (!res.ok) {
        const keptNow = kept.filter((alert) => alertIsInEffect(alert) || alertStartsLater(alert));
        setAlertFeed('unavailable', keptNow, loc);
        renderNwsAlerts(keptNow);
        refreshWalkDisplaysForAlerts();
        return;
      }
      const data = await res.json();
      if (reqId !== appState._alertsReqSeq) return;
      if (!data || !Array.isArray(data.features)) {
        const keptNow = kept.filter((alert) => alertIsInEffect(alert) || alertStartsLater(alert));
        setAlertFeed('unavailable', keptNow, loc);
        renderNwsAlerts(keptNow);
        refreshWalkDisplaysForAlerts();
        return;
      }
      const alerts = parseNwsAlerts(data);
      setAlertFeed('ready', alerts, loc);
      renderNwsAlerts(alerts);
      refreshWalkDisplaysForAlerts();
      scheduleAlertExpiryCheck();
    } catch (err) {
      if (reqId !== appState._alertsReqSeq) return;
      const keptNow = kept.filter((alert) => alertIsInEffect(alert) || alertStartsLater(alert));
      setAlertFeed('unavailable', keptNow, loc);
      renderNwsAlerts(keptNow);
      refreshWalkDisplaysForAlerts();
    } finally {
      clearTimeout(timeout);
    }
  }

  function renderNwsAlerts(alerts) {
    if (!el.nwsAlertsBanner) return;
    appState._activeNwsAlerts = alerts;
    if (!Array.isArray(alerts) || alerts.length === 0) {
      el.nwsAlertsBanner.classList.add('hidden');
      if (el.nwsAlertsDetails) el.nwsAlertsDetails.classList.add('hidden');
      if (el.nwsAlertsToggle) el.nwsAlertsToggle.setAttribute('aria-expanded', 'false');
      return;
    }

    const top = alerts[0];
    const sevClass = `severity-${(top.severity || 'moderate').toLowerCase()}`;
    el.nwsAlertsBanner.className = `nws-alerts-banner ${sevClass}`;
    if (el.nwsAlertBadge) el.nwsAlertBadge.textContent = top.rank >= 3 ? 'WARNING' : 'ADVISORY';
    if (el.nwsAlertHeadline) el.nwsAlertHeadline.textContent = `${top.event}${top.headline && top.headline !== top.event ? ` — ${top.headline}` : ''}`;
    if (el.nwsAlertMeta) el.nwsAlertMeta.textContent = alerts.length > 1 ? `+${alerts.length - 1} more · Details ▾` : 'Details ▾';

    if (el.nwsAlertsDetails) {
      el.nwsAlertsDetails.classList.add('hidden');
      el.nwsAlertsDetails.innerHTML = alerts.slice(0, 4).map(a => `
        <div class="nws-alert-item">
          <div class="nws-alert-item-title">${escapeHtml(a.event)} (${escapeHtml(a.severity)})</div>
          <div class="nws-alert-item-body">${escapeHtml((a.instruction || a.description || a.headline).slice(0, 480))}</div>
        </div>
      `).join('');
    }
    if (el.nwsAlertsToggle) el.nwsAlertsToggle.setAttribute('aria-expanded', 'false');
  }

  function decodeMetarSummary(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      return { wind: '—', visibility: '—', sky: '—', altimeter: '—' };
    }
    const text = rawText.toUpperCase();

    // Wind: 00000KT, VRB04KT, 29014G22KT
    let wind = '—';
    const calmMatch = text.match(/\b00000KT\b/);
    const vrbMatch = text.match(/\bVRB(\d{2})(?:G(\d{2}))?KT\b/);
    const dirMatch = text.match(/\b(\d{3})(\d{2,3})(?:G(\d{2,3}))?KT\b/);
    if (calmMatch) {
      wind = 'Calm (0 kt)';
    } else if (vrbMatch) {
      wind = `Variable ${parseInt(vrbMatch[1], 10)} kt${vrbMatch[2] ? ` (G${parseInt(vrbMatch[2], 10)})` : ''}`;
    } else if (dirMatch) {
      wind = `${dirMatch[1]}° @ ${parseInt(dirMatch[2], 10)} kt${dirMatch[3] ? ` (G${parseInt(dirMatch[3], 10)})` : ''}`;
    }

    // Visibility: US SM (10SM, 1/2SM, P6SM) or ICAO meters (9999, 4000)
    let visibility = '—';
    const smMatch = text.match(/\b(P?\d+(?:\/\d+)?)\s*SM\b/);
    const mMatch = text.match(/\b(9999|[0-8]\d{3})\b/);
    if (smMatch) {
      visibility = smMatch[1].startsWith('P') ? `>${smMatch[1].slice(1)} SM` : `${smMatch[1]} SM`;
    } else if (mMatch) {
      visibility = mMatch[1] === '9999' ? '10+ km' : `${(parseInt(mMatch[1], 10) / 1000).toFixed(1)} km`;
    }

    // Sky / Ceiling
    let sky = 'Clear';
    const layers = [...text.matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3})\b/g)];
    if (layers.length > 0) {
      const names = { FEW: 'Few', SCT: 'Scattered', BKN: 'Broken', OVC: 'Overcast', VV: 'Vert Vis' };
      const lowest = layers[0];
      sky = `${names[lowest[1]]} ${(parseInt(lowest[2], 10) * 100).toLocaleString()} ft`;
    } else if (/\b(CLR|SKC|CAVOK)\b/.test(text)) {
      sky = 'Clear Sky';
    } else {
      sky = '—';
    }

    // Altimeter: US A2990 -> 29.90 inHg or International Q0996 -> 996 hPa
    let altimeter = '—';
    const aMatch = text.match(/\bA(\d{2})(\d{2})\b/);
    const qMatch = text.match(/\bQ(\d{4})\b/);
    if (aMatch) {
      altimeter = `${aMatch[1]}.${aMatch[2]} inHg`;
    } else if (qMatch) {
      altimeter = `${parseInt(qMatch[1], 10)} hPa (QNH)`;
    }

    return { wind, visibility, sky, altimeter };
  }

  function inferFlightCategoryFromMetar(rawMetar) {
    if (!rawMetar) return 'VFR';
    const visMatch = rawMetar.match(/\b(\d+(?:\/\d+)?)\s*SM\b/);
    let visSm = 10;
    if (visMatch) {
      const parts = visMatch[1].split('/');
      visSm = parts.length === 2 ? (Number(parts[0]) / Number(parts[1])) : Number(parts[0]);
    }
    const ceilMatches = [...rawMetar.matchAll(/\b(?:BKN|OVC|VV)(\d{3})\b/g)];
    const minCeilFt = ceilMatches.length ? Math.min(...ceilMatches.map(m => parseInt(m[1], 10) * 100)) : 99999;
    if (minCeilFt < 500 || visSm < 1) return 'LIFR';
    if (minCeilFt < 1000 || visSm < 3) return 'IFR';
    if (minCeilFt <= 3000 || visSm <= 5) return 'MVFR';
    return 'VFR';
  }

  async function fetchNwsMetarFallback(lat, lon, signal) {
    const isLikelyUS = lat >= 18 && lat <= 72 && lon >= -170 && lon <= -65;
    if (!isLikelyUS) return null;
    try {
      const hdrs = { 'User-Agent': 'PawCastFieldStation/6.0' };
      const opts = signal ? { headers: hdrs, signal } : { headers: hdrs };
      const pRes = await fetch(`https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`, opts);
      if (!pRes.ok) return null;
      const pJson = await pRes.json();
      const stationsUrl = pJson.properties && pJson.properties.observationStations;
      if (!stationsUrl) return null;
      const sRes = await fetch(stationsUrl, opts);
      if (!sRes.ok) return null;
      const sJson = await sRes.json();
      const features = Array.isArray(sJson.features) ? sJson.features.slice(0, 4) : [];
      if (!features.length) return null;

      const first = features[0];
      const icao = first.properties.stationIdentifier;
      const obsRes = await fetch(`https://api.weather.gov/stations/${encodeURIComponent(icao)}/observations/latest`, opts);
      if (!obsRes.ok) return null;
      const obsJson = await obsRes.json();
      const rawMetar = obsJson.properties && obsJson.properties.rawMessage ? obsJson.properties.rawMessage.trim() : '';
      if (!rawMetar) return null;

      return {
        source: 'NOAA NWS METAR (Local Direct)',
        activeStation: {
          icao,
          name: first.properties.name || icao,
          distanceNm: null,
          fltCat: inferFlightCategoryFromMetar(rawMetar),
          rawMetar
        },
        datisStation: null,
        datis: null,
        nearbyAirports: features.map(f => ({
          icao: f.properties.stationIdentifier,
          name: f.properties.name || f.properties.stationIdentifier,
          distanceNm: null,
          fltCat: 'VFR'
        }))
      };
    } catch (_) {
      return null;
    }
  }

  async function loadAviationAtis(loc, requestedIcao = '') {
    if (!el.atisMetarText || !loc) return;
    stopAtisSpeechReadout();

    if (appState._atisAbortController) {
      try { appState._atisAbortController.abort(); } catch (_) { /* ignore */ }
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    appState._atisAbortController = ctrl;
    const signal = ctrl ? ctrl.signal : undefined;
    const reqId = (appState._atisReqSeq = (appState._atisReqSeq || 0) + 1);

    if (el.atisStationTitle) {
      el.atisStationTitle.textContent = requestedIcao
        ? `Tuning ${requestedIcao} aviation broadcast…`
        : `Tuning nearest airport to ${loc.name}…`;
    }
    if (el.atisInfoPill) el.atisInfoPill.textContent = 'SYNCING…';

    let payload = null;
    // 1. Try Netlify Serverless Function (provides full FAA D-ATIS + global NOAA AWC METAR)
    if (typeof window !== 'undefined' && window.location && /^https?:$/.test(window.location.protocol)) {
      try {
        const q = `/.netlify/functions/atis?lat=${encodeURIComponent(loc.lat.toFixed(4))}&lon=${encodeURIComponent(loc.lon.toFixed(4))}${requestedIcao ? `&icao=${encodeURIComponent(requestedIcao)}` : ''}`;
        let res = await fetch(q, signal ? { signal } : undefined);
        if (!res.ok && res.status >= 500) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          if (reqId !== appState._atisReqSeq) return;
          res = await fetch(q, signal ? { signal } : undefined);
        }
        if (res.ok) {
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            payload = await res.json();
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    if (reqId !== appState._atisReqSeq) return;

    // 2. Local/standalone fallback via CORS-enabled NOAA api.weather.gov METAR
    if (!payload || (!payload.activeStation && !payload.datis)) {
      const nwsFallback = await fetchNwsMetarFallback(loc.lat, loc.lon, signal);
      if (reqId !== appState._atisReqSeq) return;
      if (nwsFallback) payload = nwsFallback;
    }

    renderAviationAtis(payload, loc, requestedIcao);
  }

  function renderAviationAtis(payload, loc, requestedIcao = '') {
    if (!el.atisMetarText) return;
    if (!payload || (!payload.activeStation && !payload.datis)) {
      if (el.atisStationTitle) el.atisStationTitle.textContent = `ATIS temporarily unavailable for ${loc.name}`;
      if (el.atisInfoPill) el.atisInfoPill.textContent = 'UNAVAILABLE';
      if (el.atisSourceTag) el.atisSourceTag.textContent = 'Live on Netlify';
      if (el.atisDatisBlock) el.atisDatisBlock.classList.add('hidden');
      el.atisMetarText.textContent = 'Live FAA D-ATIS & global ICAO METAR require the Netlify function (live at pawcast-xm.netlify.app) or a US NOAA observation station.';
      appState._atisSpeakText = '';
      if (el.atisNearbyChips) el.atisNearbyChips.innerHTML = '';
      if (el.atisLiveatcLink) {
        el.atisLiveatcLink.href = 'https://www.liveatc.net/';
        if (el.atisLiveatcLabel) el.atisLiveatcLabel.textContent = 'LiveATC.net';
      }
      return;
    }

    const active = payload.activeStation || payload.datisStation;
    const datisSt = payload.datisStation || active;
    const primaryIcao = (datisSt && datisSt.icao) || (active && active.icao) || requestedIcao || '';
    const fltCat = ((active && active.fltCat) || 'VFR').toUpperCase();

    if (el.atisFltcatPill) {
      el.atisFltcatPill.textContent = fltCat;
      el.atisFltcatPill.className = `atis-fltcat-pill fltcat-${fltCat.toLowerCase()}`;
    }
    if (el.atisSourceTag) {
      el.atisSourceTag.textContent = payload.source || 'NOAA / FAA';
    }

    const distStr = active && typeof active.distanceNm === 'number' ? ` · ${active.distanceNm} nm` : '';
    if (el.atisStationTitle && active) {
      el.atisStationTitle.textContent = `${active.icao} — ${active.name}${distStr}`;
    }

    // D-ATIS broadcast block (when available)
    if (Array.isArray(payload.datis) && payload.datis.length > 0) {
      const codes = [...new Set(payload.datis.map(d => d.code).filter(Boolean))];
      if (el.atisInfoPill) {
        el.atisInfoPill.textContent = codes.length
          ? `${datisSt.icao} · INFO ${codes.join('/')}`
          : `${datisSt.icao} · D-ATIS`;
      }
      const combinedText = payload.datis
        .map(d => (payload.datis.length > 1 ? `[${(d.type || 'ATIS').toUpperCase()}] ${d.datis}` : d.datis))
        .join('\n\n');
      if (el.atisDatisText) el.atisDatisText.textContent = combinedText;
      if (el.atisDatisBlock) el.atisDatisBlock.classList.remove('hidden');
      appState._atisSpeakText = payload.datis[0].datis;
    } else {
      if (el.atisInfoPill) el.atisInfoPill.textContent = `${primaryIcao} · METAR`;
      if (el.atisDatisBlock) el.atisDatisBlock.classList.add('hidden');
      appState._atisSpeakText = active && active.rawMetar ? active.rawMetar : '';
    }

    el.atisMetarText.textContent = (active && active.rawMetar)
      ? active.rawMetar
      : 'METAR unavailable for this station.';

    // Render plain-English decoded strip from raw METAR (or D-ATIS fallback)
    if (el.atisDecodedStrip) {
      const sourceForDecode = (active && active.rawMetar) || (Array.isArray(payload.datis) && payload.datis[0] && payload.datis[0].datis) || '';
      if (sourceForDecode) {
        const dec = decodeMetarSummary(sourceForDecode);
        if (el.atisDecWind) el.atisDecWind.textContent = dec.wind;
        if (el.atisDecVis) el.atisDecVis.textContent = dec.visibility;
        if (el.atisDecSky) el.atisDecSky.textContent = dec.sky;
        if (el.atisDecAltim) el.atisDecAltim.textContent = dec.altimeter;
        el.atisDecodedStrip.classList.remove('hidden');
      } else {
        el.atisDecodedStrip.classList.add('hidden');
      }
    }

    if (el.atisLiveatcLink) {
      el.atisLiveatcLink.href = primaryIcao
        ? `https://www.liveatc.net/search/?icao=${encodeURIComponent(primaryIcao)}`
        : 'https://www.liveatc.net/';
      if (el.atisLiveatcLabel) {
        el.atisLiveatcLabel.textContent = primaryIcao ? `LiveATC (${primaryIcao})` : 'LiveATC Audio';
      }
    }

    // Nearby airport switcher chips
    if (el.atisNearbyChips && Array.isArray(payload.nearbyAirports)) {
      el.atisNearbyChips.innerHTML = payload.nearbyAirports.map(ap => {
        const isSel = active && ap.icao === active.icao;
        const dist = typeof ap.distanceNm === 'number' ? ` · ${ap.distanceNm}nm` : '';
        return `<button type="button" class="atis-airport-chip ${isSel ? 'is-active' : ''}" data-icao="${escapeHtml(ap.icao)}" title="${escapeHtml(ap.name)}">${escapeHtml(ap.icao)}${dist}</button>`;
      }).join('');
      el.atisNearbyChips.querySelectorAll('.atis-airport-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          playHardwareClick(720);
          loadAviationAtis(appState.location, btn.dataset.icao);
        });
      });
    }
  }

  // ==========================================================================
  // SOLAR DAYLIGHT ARC & 1-CLICK COPY WALK BRIEF (Pass 8 Expansive Leap)
  // ==========================================================================
  function computeSolarDaylightMetrics(sunriseIso, sunsetIso, nowDate = new Date()) {
    if (!sunriseIso || !sunsetIso) return null;
    const rise = new Date(sunriseIso);
    const set = new Date(sunsetIso);
    if (Number.isNaN(rise.getTime()) || Number.isNaN(set.getTime()) || set <= rise) return null;

    const totalMs = set.getTime() - rise.getTime();
    const elapsedMs = nowDate.getTime() - rise.getTime();
    const rawPct = elapsedMs / totalMs;
    const progress = Math.max(0, Math.min(1, rawPct));
    const goldenStart = new Date(set.getTime() - 60 * 60 * 1000);

    const fmtHm = (ms) => {
      const mins = Math.max(0, Math.round(ms / 60000));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h > 0 ? `${h}h ${m}m` : `${m}m`;
    };
    const fmtClock = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' AM', 'a').replace(' PM', 'p');

    let phase = 'day';
    let statusText = `${fmtHm(set.getTime() - nowDate.getTime())} daylight left`;
    if (rawPct < 0) {
      phase = 'predawn';
      statusText = `Sunrise in ${fmtHm(rise.getTime() - nowDate.getTime())}`;
    } else if (rawPct >= 1) {
      phase = 'night';
      statusText = 'After sunset · cooler pavement';
    } else if (nowDate >= goldenStart) {
      phase = 'golden';
      statusText = `Golden Hour · ${fmtHm(set.getTime() - nowDate.getTime())} left`;
    }

    return {
      progress,
      phase,
      statusText,
      riseLabel: fmtClock(rise),
      setLabel: fmtClock(set),
      goldenLabel: `Golden Hr ${fmtClock(goldenStart)}`
    };
  }

  function renderSolarDaylightArc(sunriseIso, sunsetIso) {
    if (!el.solarArcCard) return;
    const m = computeSolarDaylightMetrics(sunriseIso, sunsetIso);
    if (!m) {
      el.solarArcCard.classList.add('hidden');
      return;
    }
    el.solarArcCard.classList.remove('hidden');
    if (el.solarArcStatus) el.solarArcStatus.textContent = m.statusText;
    if (el.solarArcGolden) el.solarArcGolden.textContent = m.goldenLabel;
    if (el.solarRiseLbl) el.solarRiseLbl.textContent = `☀ ${m.riseLabel}`;
    if (el.solarSetLbl) el.solarSetLbl.textContent = `☾ ${m.setLabel}`;

    // Quadratic Bezier point P(t) for M 18 36 Q 130 -16 242 36
    const t = m.progress;
    const inv = 1 - t;
    const x = inv * inv * 18 + 2 * inv * t * 130 + t * t * 242;
    const y = inv * inv * 36 + 2 * inv * t * (-16) + t * t * 36;
    if (el.solarArcProgress) {
      el.solarArcProgress.setAttribute('stroke-dasharray', `${(t * 100).toFixed(1)} 100`);
    }
    if (el.solarSunDot) {
      el.solarSunDot.setAttribute('cx', x.toFixed(1));
      el.solarSunDot.setAttribute('cy', y.toFixed(1));
      el.solarSunDot.setAttribute('fill', m.phase === 'night' || m.phase === 'predawn' ? '#94A3B8' : '#FDBA74');
    }
  }

  function buildWalkBriefText(loc, cur, safety, pet, packVerdicts, bestWindowLabel, units = 'imperial') {
    if (!loc || !cur || !safety || !pet) return '';
    const isImp = units === 'imperial';
    const airVal = isImp ? `${Math.round((cur.tempC * 9 / 5) + 32)}°F` : `${Math.round(cur.tempC)}°C`;
    const feelsVal = isImp ? `${Math.round((cur.feelsC * 9 / 5) + 32)}°F` : `${Math.round(cur.feelsC)}°C`;
    const aspVal = isImp ? `${safety.surfaces.asphaltF}°F` : `${safety.surfaces.asphaltC}°C`;
    const packLine = Array.isArray(packVerdicts) && packVerdicts.length >= 2
      ? `\nPack Check: ${packVerdicts.map(v => `${v.name} (${v.tag})`).join(' · ')}`
      : '';
    const override = getCombinedWalkStatus(pet, safety, appState._lastAllergyResult, cur);
    const walkLine = override.headline || `${safety.pawTitle} (${safety.pawPill})`;
    return `PawCast (${PAWCAST_VERSION}) — ${loc.name}\nAir: ${airVal} (Feels ${feelsVal}) · Pavement: ~${aspVal}\nWalk Check for ${pet.name}: ${walkLine}${packLine}\nBest Window: ${override.blocksGood && override.level !== 'green' ? 'Wait' : (bestWindowLabel || 'See 24-Hr')}`;
  }

  async function handleCopyWalkBrief() {
    if (!appState.weather || !appState._lastSafety) {
      showToast('Wait for weather data to load before copying a walk brief.', { type: 'info' });
      return;
    }
    const pet = getActiveDog();
    const verdicts = appState.dogs.length >= 2
      ? evaluatePackVerdicts(appState.dogs, appState.weather.current, appState._lastAllergyResult)
      : [];
    const text = buildWalkBriefText(
      appState.location,
      appState.weather.current,
      appState._lastSafety,
      pet,
      verdicts,
      appState._lastBestWindowLabel,
      appState.units
    );
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(`Copied walk brief for ${appState.location.name} to clipboard!`, { type: 'success' });
    } catch (_) {
      showToast('Could not access clipboard in this browser context.', { type: 'info' });
    }
  }

  function capitalize(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadJSON(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.error('Storage save error:', e);
    }
  }


  function showFirstRunGate() {
    const gate = document.getElementById('first-run-gate');
    if (!gate) return;
    gate.classList.remove('hidden');
    gate.setAttribute('aria-hidden', 'false');
    const chassis = document.querySelector('.station-chassis');
    if (chassis) chassis.inert = true;
    const gps = document.getElementById('first-run-gps-btn');
    if (gps) gps.focus();
  }

  function hideFirstRunGate() {
    const gate = document.getElementById('first-run-gate');
    if (!gate) return;
    gate.classList.add('hidden');
    gate.setAttribute('aria-hidden', 'true');
    const chassis = document.querySelector('.station-chassis');
    if (chassis) chassis.inert = false;
  }

  function setupFirstRunGate() {
    const gps = document.getElementById('first-run-gps-btn');
    const search = document.getElementById('first-run-search-btn');
    if (gps) gps.addEventListener('click', () => {
      playHardwareClick(740);
      getUserGeolocation();
    });
    if (search) search.addEventListener('click', () => {
      playHardwareClick(700);
      hideFirstRunGate();
      if (el.locationInput) el.locationInput.focus();
    });
    const packEdit = document.getElementById('pack-deck-edit-btn');
    if (packEdit) packEdit.addEventListener('click', () => {
      playHardwareClick(700);
      openPetModal();
    });
    const scroller = el.hourlyScroller;
    if (scroller) {
      scroller.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const cards = Array.from(scroller.querySelectorAll('.hour-card'));
        if (!cards.length) return;
        e.preventDefault();
        const current = cards.findIndex((c) => c.tabIndex === 0);
        const next = e.key === 'ArrowRight'
          ? Math.min(cards.length - 1, Math.max(0, current) + 1)
          : Math.max(0, (current < 0 ? 0 : current) - 1);
        selectHourIndex(next, true);
        cards[next].focus();
      });
    }
  }

  function charlieStateFor(safety, cur, allergyResult) {
    const combined = getCombinedWalkStatus(getActiveDog(), safety, allergyResult, cur, appState._alertFeed || { state: 'ready', alerts: [] });
    if (combined.level === 'red' || combined.level === 'yellow' || combined.blocksGood) {
      if (safety && safety.surfaces && safety.surfaces.asphaltF >= 105) return 'heat';
      if (cur && cur.weatherCode >= 95) return null;
      if (cur && (cur.pop >= 50 || (cur.weatherCode >= 51 && cur.weatherCode <= 82))) return 'rain';
      if (combined.charlie) return combined.charlie;
      return null;
    }
    if (cur && (cur.pop >= 50 || (cur.weatherCode >= 51 && cur.weatherCode <= 99))) return 'rain';
    const heatIsReason = safety && (
      safety.surfaces.asphaltF >= 105 ||
      safety.heatStatus === 'red' ||
      (safety.pawStatus === 'red' && safety.tempF >= 80)
    );
    if (heatIsReason) return 'heat';
    if (allergyResult && allergyResult.profile && allergyResult.profile.maxScore >= 3.5) return 'sniff';
    // Caution without a heat cause has no matching drawing. Do not show the happy sprite beside a warning.
    if (safety && (safety.pawStatus === 'yellow' || safety.heatStatus === 'yellow' || safety.pawStatus === 'red')) return null;
    return 'happy';
  }

  function setCharlieSprite(img, state) {
    if (!img) return;
    const file = {
      happy: 'assets/charlie/charlie-happy.webp',
      heat: 'assets/charlie/charlie-heat.webp',
      rain: 'assets/charlie/charlie-rain.webp',
      sniff: 'assets/charlie/charlie-sniff.webp'
    }[state];
    if (!file) {
      img.hidden = true;
      img.classList.add('hidden');
      return;
    }
    img.hidden = false;
    img.classList.remove('hidden');
    if (img.getAttribute('src') !== file) img.setAttribute('src', file);
  }

  function pawDialState(safety) {
    if (!safety) return { label: 'Waiting for surface estimate', angle: -70 };
    if (safety.tempF < 20) return { label: `Freeze hazard · ${fmtTempF(safety.surfaces.asphaltF, true)}`, angle: -80 };
    if (safety.tempF < 32) return { label: `Chilly ground · ${fmtTempF(safety.surfaces.asphaltF, true)}`, angle: -50 };
    if (safety.surfaces.asphaltF >= 125) return { label: `Burn risk · ${fmtTempF(safety.surfaces.asphaltF, true)}`, angle: 70 };
    if (safety.surfaces.asphaltF >= 105) return { label: `Caution · ${fmtTempF(safety.surfaces.asphaltF, true)}`, angle: 25 };
    return { label: `Safe · ${fmtTempF(safety.surfaces.asphaltF, true)}`, angle: -20 };
  }

  function renderWalkSafetyTimeline(hourly) {
    const root = document.getElementById('walk-safety-timeline');
    const summary = document.getElementById('walk-timeline-summary');
    const nowTag = document.getElementById('walk-timeline-now');
    if (!root) return;
    root.innerHTML = '';
    if (!Array.isArray(hourly) || !hourly.length) {
      if (summary) summary.textContent = 'Timeline unavailable until the hourly forecast loads.';
      return;
    }
    let safe = 0, caution = 0, alert = 0;
    hourly.slice(0, 24).forEach((h, idx) => {
      const saf = calculateDualSafetyIndex(h.tempC, h.humidity, h.windKmh, h.isDay, h.uv);
      const worst = hourWalkLevel(h, idx);
      const word = worst === 'red' ? 'Alert' : worst === 'yellow' ? 'Caution' : 'Safe';
      if (word === 'Safe') safe += 1;
      else if (word === 'Caution') caution += 1;
      else alert += 1;
      const slot = document.createElement('div');
      slot.className = `walk-safety-slot ${word === 'Safe' ? 'safe' : word === 'Caution' ? 'caution' : 'alert'}`;
      const timeStr = idx === 0 ? 'Now' : h.time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
      slot.innerHTML = `<span>${escapeHtml(timeStr)}</span><span class="slot-word">${word}</span>`;
      slot.title = `${timeStr}: ${word}. Pavement ~${fmtTempF(saf.surfaces.asphaltF, true)}. Rain ${h.pop}%`;
      root.appendChild(slot);
    });
    if (nowTag) nowTag.textContent = `Now ${hourly[0] ? fmtTempC(hourly[0].tempC, true) : '—'}`;
    if (summary) summary.textContent = `${safe} hours Safe, ${caution} hours Caution, ${alert} hours Alert. Each hour shows a word, not color alone.`;
  }

  function gearForDog(dog, safety, allergyResult) {
    const items = [];
    if (!dog || !safety) return items;
    if (safety.surfaces.asphaltF >= 105) items.push({ title: 'Shaded trail', copy: `Pavement is about ${fmtTempF(safety.surfaces.asphaltF, true)}. Prefer grass and shade for ${dog.name}.` });
    if (safety.surfaces.asphaltF >= 125) items.push({ title: 'Paw booties', copy: `Asphalt is in the burn-risk range for ${dog.name}. Booties or a different route are advised.` });
    if (safety.tempF < 36 && (dog.size === 'small' || dog.coat === 'short' || dog.coat === 'hairless' || dog.age === 'puppy' || dog.age === 'senior')) {
      items.push({ title: 'Coat or sweater', copy: `${dog.name}'s size, coat, or age means extra warmth on this walk.` });
    }
    if (dog.snout === 'brachy' && (safety.heatStatus !== 'green' || safety.tempF >= 75)) {
      items.push({ title: 'Cooling harness / short loop', copy: `${dog.name} is flat-faced, so heat and humidity need a shorter, calmer walk.` });
    }
    if (dog.coat === 'dark' && safety.surfaces.asphaltF >= 95) {
      items.push({ title: 'Shade breaks', copy: `${dog.name}'s dark coat absorbs more sun. Plan shade and water.` });
    }
    if (dog.allergy === 'sensitive' && allergyResult && allergyResult.profile && allergyResult.profile.maxScore >= 3.5) {
      items.push({ title: 'Paw wipe kit', copy: `${dog.name} is allergy-sensitive. Wipe paws and coat after grass or pollen exposure.` });
    }
    const gearStatus = getCombinedWalkStatus(dog, safety, allergyResult, appState.weather && appState.weather.current);
    if (gearStatus.blocksGood && gearStatus.level !== 'green') {
      items.unshift({ title: 'Follow the alert', copy: gearStatus.headline });
    }
    if (!items.length) items.push({ title: 'Standard walk kit', copy: `Water, leash, and a 7-second pavement check are enough for ${dog.name} right now.` });
    return items;
  }

  function renderPackDeck(cur, safety, allergyResult) {
    const cards = document.getElementById('pack-profile-cards');
    const gear = document.getElementById('pack-gear-deck');
    const speech = document.getElementById('charlie-pack-speech');
    if (!cards) return;
    const active = getActiveDog();
    cards.innerHTML = appState.dogs.map((dog) => {
      const saf = cur ? calculateDualSafetyIndex(cur.tempC, cur.humidity, cur.windKmh, cur.isDay, cur.uv, dog) : null;
      const alertOverride = getCombinedWalkStatus(dog, saf, allergyResult, cur);
      const status = saf && (saf.pawStatus === 'red' || saf.heatStatus === 'red')
        ? saf.pawPill
        : (alertOverride.blocksGood && alertOverride.level !== 'green'
          ? (alertOverride.level === 'red' ? 'Alert' : 'Caution')
          : (saf ? saf.pawPill : 'Waiting'));
      return `<button type="button" class="pack-profile-card ${dog.id === active.id ? 'is-active' : ''}" data-pack-card-id="${escapeHtml(dog.id)}" role="listitem">
        <strong>${escapeHtml(dog.name)}</strong>
        <p>${escapeHtml(status)}</p>
        <div class="pack-trait-row">
          <span class="pack-trait">${escapeHtml(capitalize(dog.size))} size</span>
          <span class="pack-trait">${escapeHtml(capitalize(dog.coat))} coat</span>
          <span class="pack-trait">${dog.snout === 'brachy' ? 'Flat-faced snout' : 'Standard snout'}</span>
          <span class="pack-trait">${escapeHtml(capitalize(dog.age))}</span>
          <span class="pack-trait">${dog.allergy === 'sensitive' ? 'Allergy-sensitive' : 'No known allergies'}</span>
        </div>
      </button>`;
    }).join('');
    cards.querySelectorAll('[data-pack-card-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playHardwareClick(720);
        setActiveDog(btn.dataset.packCardId);
      });
    });
    const items = gearForDog(active, safety, allergyResult);
    if (gear) {
      gear.innerHTML = items.map((item) => `<article class="gear-card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.copy)}</p></article>`).join('');
    }
    if (speech) {
      speech.textContent = `${active.name}: ${capitalize(active.size)} size, ${active.coat} coat, ${active.snout === 'brachy' ? 'flat-faced snout' : 'standard snout'}, ${active.age}. These traits change today's walk advice.`;
    }
  }

  function rainCountdown(hourly) {
    if (!Array.isArray(hourly) || !hourly.length) return { label: '—', detail: 'Hourly rain forecast unavailable.', minutes: null };
    if ((hourly[0].pop || 0) >= 50) return { label: 'Now', detail: `Rain chance is ${hourly[0].pop}% this hour.`, minutes: 0 };
    for (let i = 1; i < hourly.length; i++) {
      if ((hourly[i].pop || 0) >= 50) {
        const mins = i * 60;
        return { label: `${mins} MIN`, detail: `Rain chance reaches ${hourly[i].pop}% around ${hourly[i].time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })}.`, minutes: mins };
      }
    }
    return { label: 'None in 24h', detail: 'No hour in the next day reaches a 50% rain chance.', minutes: null };
  }

  function renderWalkDesk(cur, safety, pet, data, allergyResult, bestWindowLabel) {
    const state = charlieStateFor(safety, cur, allergyResult);
    setCharlieSprite(document.getElementById('charlie-overview-sprite'), state);
    setCharlieSprite(document.getElementById('charlie-pack-sprite'), state);
    setCharlieSprite(document.getElementById('charlie-sniff-sprite'), 'sniff');
    setCharlieSprite(document.getElementById('charlie-radar-sprite'), 'rain');

    const dial = pawDialState(safety);
    const dialStatus = getCombinedWalkStatus(pet, safety, allergyResult, cur);
    const needle = document.getElementById('paw-dial-needle');
    const dialLabel = document.getElementById('paw-dial-label');
    if (needle) needle.setAttribute('transform', `rotate(${dial.angle} 100 100)`);
    if (dialLabel) dialLabel.textContent = dialStatus.blocksGood && dialStatus.level !== 'green' && /^Safe/.test(dial.label)
      ? dialStatus.headline
      : dial.label;

    const aspStatus = document.getElementById('atlas-asphalt-status');
    const lawnStatus = document.getElementById('atlas-lawn-status');
    if (aspStatus && safety) {
      const alertOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
      const pavementText = safety.surfaces.asphaltF >= 125 ? 'Burn risk' : safety.surfaces.asphaltF >= 105 ? 'Caution' : safety.tempF < 32 ? 'Cold watch' : 'Paw safe';
      aspStatus.textContent = alertOverride.blocksGood && safety.surfaces.asphaltF < 125 && alertOverride.level !== 'green'
        ? (alertOverride.level === 'red' ? 'Alert' : 'Check alert')
        : pavementText;
    }
    if (lawnStatus && safety) {
      lawnStatus.textContent = safety.surfaces.grassF < 32 ? 'Cold lawn' : 'Lawn cooler than asphalt';
    }
    const compare = document.getElementById('atlas-compare-copy');
    if (compare && safety) {
      const compareStatus = getCombinedWalkStatus(pet, safety, allergyResult, cur);
      compare.textContent = compareStatus.blocksGood && compareStatus.level !== 'green'
        ? compareStatus.headline
        : `Asphalt ~${fmtTempF(safety.surfaces.asphaltF, true)} versus lawn ~${fmtTempF(safety.surfaces.grassF, true)}. Prefer the cooler surface for ${pet.name}.`;
    }

    const setTxt = (id, val) => { const n = document.getElementById(id); if (n) n.textContent = val; };
    if (cur) {
      setTxt('atlas-air-temp', fmtTempC(cur.tempC, true));
      setTxt('atlas-feels-temp', fmtTempC(cur.feelsC, true));
      setTxt('atlas-uv-val', `${cur.uv} (${getUvCategory(cur.uv)})`);
      setTxt('atlas-best-window', bestWindowLabel || '—');
      setTxt('sniff-air-temp', `Air ${fmtTempC(cur.tempC, true)}`);
      setTxt('sniff-humidity', `Humidity ${cur.humidity}%`);
      setTxt('radar-wind-readout', `Wind ${appState.units === 'imperial' ? Math.round(cur.windKmh * 0.621371) + ' mph' : Math.round(cur.windKmh) + ' km/h'}`);
    }

    const bestEl = document.getElementById('walk-plan-best');
    const alertOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
    if (bestEl) bestEl.textContent = alertOverride.blocksGood && alertOverride.level !== 'green'
      ? `Best time: wait · ${alertOverride.headline}`
      : (alertOverride.note ? `Best time: ${bestWindowLabel || '—'} · ${alertOverride.note}` : `Best time: ${bestWindowLabel || '—'}`);
    if (data && data.hourly) {
      document.querySelectorAll('.walk-dur-btn').forEach((btn) => {
        const mins = parseInt(btn.dataset.mins, 10) || 30;
        const res = evaluateWalkDurationOutlook(mins, cur, data.hourly, data.daily[0] && data.daily[0].sunset, pet);
        const alertOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
        const durationAlert = walkDurationAlertLevel(mins);
        const word = res.level === 'red' || durationAlert.level === 'red' ? 'Alert'
          : (!durationAlert.carefree || durationAlert.level === 'yellow' || (alertOverride.blocksGood && alertOverride.level !== 'green' && durationAlert.level !== 'green')
            ? 'Caution'
            : (res.level === 'yellow' ? 'Caution' : 'Safe'));
        btn.textContent = `${mins} min · ${word}`;
      });
    }
    const legend = document.getElementById('walk-plan-legend');
    if (legend && data && data.hourly) {
      const bits = [15, 30, 60].map((mins) => {
        const res = evaluateWalkDurationOutlook(mins, cur, data.hourly, data.daily[0] && data.daily[0].sunset, pet);
        const legendOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
        const durationAlert = walkDurationAlertLevel(mins);
        const word = res.level === 'red' || durationAlert.level === 'red' ? 'Alert'
          : (!durationAlert.carefree || durationAlert.level === 'yellow' || (legendOverride.blocksGood && legendOverride.level !== 'green' && durationAlert.level !== 'green')
            ? 'Caution'
            : (res.level === 'yellow' ? 'Caution' : 'Safe'));
        return `${mins} min: ${word}`;
      });
      legend.textContent = bits.join(' · ');
    }

    renderWalkSafetyTimeline(data && data.hourly);
    renderPackDeck(cur, safety, allergyResult);

    const sniffSpeech = document.getElementById('charlie-sniff-speech');
    const riskCopy = document.getElementById('sniff-allergy-risk-copy');
    if (allergyResult && allergyResult.profile) {
      const p = allergyResult.profile;
      const aqiWord = p.hasLiveAqi ? `AQI ${p.usAqi}` : 'AQI unavailable';
      if (sniffSpeech) sniffSpeech.textContent = `Pollen peak is ${p.dominantName} at ${p.maxScore.toFixed(1)} / 10. ${aqiWord}. Wipe paws if ${pet.name} walks through grass.`;
      if (riskCopy) {
        riskCopy.textContent = pet.allergy === 'sensitive'
          ? `${pet.name} is allergy-sensitive. Current estimated pollen/mold peak is ${p.maxScore.toFixed(1)} / 10 (${p.dominantName}).`
          : `${pet.name} has no saved allergy flag. Current estimated pollen/mold peak is ${p.maxScore.toFixed(1)} / 10 (${p.dominantName}).`;
      }
      const aqiWordEl = document.getElementById('sniff-aqi-word');
      if (aqiWordEl) aqiWordEl.textContent = p.hasLiveAqi ? (p.usAqi <= 50 ? 'Good' : p.usAqi <= 100 ? 'Moderate' : 'Unhealthy range') : 'Unavailable';
    } else if (sniffSpeech) {
      sniffSpeech.textContent = 'Air quality data is unavailable. Pollen estimates will appear when the service responds.';
    }

    const rain = rainCountdown(data && data.hourly);
    setTxt('rain-countdown-val', rain.label);
    setTxt('rain-countdown-detail', rain.detail);
    const radarSpeech = document.getElementById('charlie-radar-speech');
    if (radarSpeech) radarSpeech.textContent = rain.minutes === 0
      ? 'Rain is already likely. Check radar before heading out.'
      : rain.minutes
        ? `Incoming rain in about ${rain.minutes} minutes. A short walk may still fit if surfaces are safe.`
        : 'No 50% rain hour is showing in the next day. Still check radar for nearby cells.';
    const radarOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
    if (radarSpeech && radarOverride && radarOverride.blocksGood && radarOverride.level !== 'green') {
      radarSpeech.textContent = radarOverride.headline;
    }
    const qwTitle = document.getElementById('quick-walk-title');
    const qwCopy = document.getElementById('quick-walk-copy');
    if (qwTitle && qwCopy && safety) {
      const rainSoon = rain.minutes !== null && rain.minutes <= 60;
      const alertOverride = getCombinedWalkStatus(pet, safety, allergyResult, cur);
      const surfaceOk = !(alertOverride && alertOverride.blocksGood && alertOverride.level !== 'green') && safety.pawStatus === 'green' && safety.heatStatus !== 'red';
      if (rainSoon && surfaceOk) {
        qwTitle.textContent = 'Quick walk: go now';
        qwCopy.textContent = `A 15-minute route on grass looks workable before rain. Surfaces: ${safety.pawPill}.`;
      } else if (!surfaceOk) {
        qwTitle.textContent = 'Quick walk: wait or change route';
        qwCopy.textContent = `${safety.pawTitle}. ${safety.pawDesc}`;
      } else {
        qwTitle.textContent = 'Quick walk: conditions look steady';
        qwCopy.textContent = rain.detail;
      }
      if (alertOverride && alertOverride.blocksGood) {
        qwTitle.textContent = 'Quick walk: wait';
        qwCopy.textContent = alertOverride.headline;
      }
    }
  }


  function formatWalkIndicator(pet, safety, allergyResult, cur, feed = null) {
    return getCombinedWalkStatus(pet, safety, allergyResult, cur, feed).headline;
  }

  function announceWalkStatus(text) {
    if (!text || text === appState._lastAnnouncedWalk) return;
    appState._lastAnnouncedWalk = text;
    const live = document.getElementById('walk-status-live');
    if (live) live.textContent = text;
  }

  function renderHourlyPreview(hourly) {
    const root = document.getElementById('hourly-preview');
    if (!root) return;
    root.innerHTML = '';
    if (!Array.isArray(hourly) || !hourly.length) {
      root.textContent = 'Hourly forecast unavailable';
      return;
    }
    const isImp = appState.units === 'imperial';
    const hours = hourly.slice(0, 8);
    const temps = hours.map((h) => isImp ? Math.round((h.tempC * 9 / 5) + 32) : Math.round(h.tempC));
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const span = Math.max(1, maxT - minT);
    const points = temps.map((temp, idx) => {
      const x = hours.length === 1 ? 50 : (idx / (hours.length - 1)) * 100;
      const y = 28 - ((temp - minT) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    line.setAttribute('class', 'hourly-preview-line');
    line.setAttribute('viewBox', '0 0 100 32');
    line.setAttribute('preserveAspectRatio', 'none');
    line.setAttribute('aria-hidden', 'true');
    line.innerHTML = `<polyline fill="none" stroke="#E56B25" stroke-width="1.6" points="${points}"></polyline>`;
    root.appendChild(line);

    hours.forEach((h, idx) => {
      const col = document.createElement('div');
      col.className = 'hourly-preview-col';
      const timeStr = idx === 0 ? 'Now' : h.time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
      const temp = temps[idx];
      const cond = getWeatherConditionInfo(h.weatherCode, h.isDay);
      const wind = isImp ? Math.round(h.windKmh * 0.621371) : Math.round(h.windKmh);
      const windUnit = isImp ? 'mph' : 'km/h';
      col.innerHTML = `<div class="hp-time">${escapeHtml(timeStr)}</div><div aria-hidden="true">${cond.emoji}</div><div class="hp-temp">${temp}°</div><div class="hp-rain">${h.pop}% rain</div><div class="hp-wind">${wind} ${windUnit}</div>`;
      col.setAttribute('aria-label', `${timeStr}, ${cond.label}, ${temp} degrees, ${h.pop}% rain, wind ${wind} ${windUnit}`);
      root.appendChild(col);
    });
  }

  let hashRealignStopped = false;
  function scheduleHashRealign() {
    if (hashRealignStopped) return;
    realignHashTarget();
    window.setTimeout(() => { if (!hashRealignStopped) realignHashTarget(); }, 250);
    window.setTimeout(() => { if (!hashRealignStopped) realignHashTarget(); }, 900);
  }

  function realignHashTarget() {
    const id = (location.hash || '').replace(/^#/, '');
    if (!id) return;
    if (id === 'top' || id === 'section-overview' || id === 'main-content') {
      window.scrollTo(0, 0);
      setActiveNav('top');
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    const nav = document.querySelector('.station-quick-nav');
    const navBottom = nav ? nav.getBoundingClientRect().bottom : 52;
    const top = target.getBoundingClientRect().top + window.scrollY - navBottom - 12;
    window.scrollTo(0, Math.max(0, top));
    setActiveNav(id);
  }

  function setActiveNav(sectionId) {
    document.querySelectorAll('.quick-nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.section === sectionId);
    });
  }

  function initHashAndMenus() {
    const stop = () => { hashRealignStopped = true; };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchmove', stop, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
      if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) stop();
    });
    window.addEventListener('hashchange', () => {
      hashRealignStopped = false;
      scheduleHashRealign();
    });
    document.querySelectorAll('.quick-nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.dataset.section;
        if (id === 'top') {
          e.preventDefault();
          hashRealignStopped = true;
          window.scrollTo(0, 0);
          setActiveNav('top');
          history.replaceState(null, '', '#top');
        }
      });
    });

    const search = document.getElementById('location-input');
    const cityMenu = document.getElementById('saved-city-menu');
    if (search && cityMenu) {
      search.addEventListener('focus', () => {
        cityMenu.hidden = false;
        cityMenu.classList.remove('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.station-search-module')) {
          cityMenu.hidden = true;
          cityMenu.classList.add('hidden');
        }
      });
    }
    const dogBtn = document.getElementById('pet-profile-btn');
    const dogMenu = document.getElementById('dog-switch-menu');
    if (dogBtn && dogMenu) {
      dogBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = dogMenu.hidden;
        dogMenu.hidden = !open;
        dogMenu.classList.toggle('hidden', !open);
        dogBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.dog-menu-wrap')) {
          dogMenu.hidden = true;
          dogMenu.classList.add('hidden');
          dogBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    const showAll = document.getElementById('forecast-show-all-btn');
    const daily = document.getElementById('daily-list');
    if (showAll && daily) {
      showAll.addEventListener('click', () => {
        const expanded = daily.classList.toggle('is-expanded');
        showAll.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        showAll.textContent = expanded ? 'Show fewer days' : 'Show all 7';
      });
    }
    if (location.hash) scheduleHashRealign();
  }

  if (typeof globalThis !== 'undefined' && globalThis.__PAWCAST_EXPORT_TEST_HOOKS__) {
    globalThis.__PAWCAST_TEST_API__ = {
      calculateSurfaceTemps,
      computeNwsHeatIndexF,
      calculateDualSafetyIndex,
      parseOpenMeteoPayload,
      classifyBarometricPressure,
      getWalkWindowCautionLabel,
      getDynamicWeatherTip,
      getLunarPhase,
      saveWeatherCache,
      loadWeatherCache,
      evaluatePackVerdicts,
      formatAtisForSpeech,
      inferFlightCategoryFromMetar,
      decodeMetarSummary,
      computeSolarDaylightMetrics,
      buildWalkBriefText,
      parseNwsAlerts,
      getAlertWalkOverride,
      getCombinedWalkStatus,
      alertIsInEffect,
      alertActionFor,
      alertUpcomingActionFor,
      alertOverlapsWalk,
      walkDurationAlertLevel,
      alertStartsWithin,
      hourWalkLevel,
      evaluateWalkDurationOutlook,
      charlieStateFor,
      formatWalkIndicator,
      pawDialState,
      rainCountdown,
      gearForDog,
      PAWCAST_VERSION
    };
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
