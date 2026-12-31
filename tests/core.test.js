#!/usr/bin/env node
/**
 * PawCast Core Meteorological & Safety Unit Tests (zero external dependencies)
 * Run with: node tests/core.test.js
 */
const assert = require('node:assert/strict');
const path = require('node:path');

// Minimal DOM/browser stubs so app.js can load cleanly in Node
globalThis.__PAWCAST_EXPORT_TEST_HOOKS__ = true;
globalThis.window = globalThis;
globalThis.localStorage = {
  _store: new Map(),
  getItem(k) { return this._store.has(k) ? this._store.get(k) : null; },
  setItem(k, v) { this._store.set(k, String(v)); },
  removeItem(k) { this._store.delete(k); }
};
globalThis.document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  body: { classList: { add() {}, remove() {}, toggle() {} } }
};
globalThis.navigator = { geolocation: null };

require(path.resolve(__dirname, '..', 'app.js'));
const api = globalThis.__PAWCAST_TEST_API__;
assert.ok(api, 'Expected __PAWCAST_TEST_API__ to be exported from app.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    throw err;
  }
}

console.log('Running PawCast core unit tests...');

test('calculateSurfaceTemps: hot sunny day raises asphalt above air temp', () => {
  const s = api.calculateSurfaceTemps(88, true, 9, 4);
  assert.ok(s.asphaltF >= 125, `Expected asphalt >= 125F, got ${s.asphaltF}`);
  assert.equal(s.grassF, 86);
});

test('calculateSurfaceTemps: peak sun can add up to the cited 60F asphalt range', () => {
  const s = api.calculateSurfaceTemps(80, true, 9, 0);
  assert.ok(s.asphaltF >= 80 + 55, `Expected near +60F sun add, got asphalt ${s.asphaltF}`);
  assert.ok(s.asphaltF <= 80 + 60, `Sun add should not exceed 60F, got asphalt ${s.asphaltF}`);
});

test('calculateSurfaceTemps: night or UV=0 keeps asphalt at air temp', () => {
  const s = api.calculateSurfaceTemps(40, false, 0, 5);
  assert.equal(s.asphaltF, 40);
  assert.equal(s.grassF, 36);
});

test('calculateDualSafetyIndex: 29F freezing morning is CHILLY GROUND, never heat', () => {
  const saf = api.calculateDualSafetyIndex(-1.7, 68, 6, true, 0.5);
  assert.equal(saf.pawStatus, 'yellow');
  assert.equal(saf.pawPill, 'CHILLY GROUND');
  assert.equal(saf.heatPill, 'FREEZING');
});

test('calculateDualSafetyIndex: 15F frigid morning triggers red FREEZE HAZARD', () => {
  const saf = api.calculateDualSafetyIndex(-9.5, 50, 12, true, 1);
  assert.equal(saf.pawStatus, 'red');
  assert.equal(saf.pawPill, 'FREEZE HAZARD');
});

test('getWalkWindowCautionLabel: freezing 29F never says Shade / Grass Advised', () => {
  const saf = api.calculateDualSafetyIndex(-1.7, 68, 6, true, 0.5);
  const label = api.getWalkWindowCautionLabel(saf, { pop: 0 });
  assert.equal(label, 'Frosty · Salt Watch');
  assert.ok(!/shade/i.test(label), `Unexpected shade label at 29F: ${label}`);
});

test('getWalkWindowCautionLabel: warm 110F asphalt says Shade / Grass Advised', () => {
  const saf = api.calculateDualSafetyIndex(29.5, 45, 5, true, 7); // ~85F air, ~110F+ asphalt
  assert.ok(saf.surfaces.asphaltF >= 105);
  const label = api.getWalkWindowCautionLabel(saf, { pop: 0 });
  assert.equal(label, 'Shade / Grass Advised');
});

test('getWalkWindowCautionLabel: rain >= 40% in mild temp says Rain · Wet Paws', () => {
  const saf = api.calculateDualSafetyIndex(16, 85, 10, true, 1);
  const label = api.getWalkWindowCautionLabel(saf, { pop: 60 });
  assert.equal(label, 'Rain · Wet Paws');
});

test('getDynamicWeatherTip: freezing 30F shows frosty/salt tip, not sun-baked tip', () => {
  const saf = api.calculateDualSafetyIndex(-1.1, 65, 6, true, 0.2);
  const tip = api.getDynamicWeatherTip({ pop: 0, precipMm: 0 }, saf);
  assert.ok(/frosty|salt/i.test(tip), `Expected frosty tip, got: ${tip}`);
  assert.ok(!/sun-baked/i.test(tip));
});

test('getDynamicWeatherTip: hot pavement >= 105F shows 7-second bare-hand test', () => {
  const saf = api.calculateDualSafetyIndex(30, 45, 3, true, 8);
  const tip = api.getDynamicWeatherTip({ pop: 0, precipMm: 0 }, saf);
  assert.ok(/7 seconds/i.test(tip), `Expected 7-second tip, got: ${tip}`);
});

test('classifyBarometricPressure: classifies sea-level regimes & handles malformed values', () => {
  assert.equal(api.classifyBarometricPressure(1024), 'High Pressure · Fair');
  assert.equal(api.classifyBarometricPressure(1015), 'Standard · Steady');
  assert.equal(api.classifyBarometricPressure(1002), 'Low Pressure · Unsettled');
  assert.equal(api.classifyBarometricPressure(NaN), 'Standard · Steady');
  assert.equal(api.classifyBarometricPressure(null), 'Standard · Steady');
});

test('parseOpenMeteoPayload: prefers pressure_msl over surface_pressure (Denver high-altitude fix)', () => {
  const mockPayload = {
    timezone: 'America/Denver',
    current: {
      time: '2026-12-20T07:30',
      temperature_2m: 5.0,
      apparent_temperature: 2.2,
      relative_humidity_2m: 47,
      weather_code: 3,
      wind_speed_10m: 8.0,
      wind_gusts_10m: 14.0,
      wind_direction_10m: 280,
      pressure_msl: 1016.4,
      surface_pressure: 830.2,
      precipitation: 0,
      is_day: 1
    },
    hourly: {
      time: ['2026-12-20T07:00', '2026-12-20T08:00'],
      temperature_2m: [3.2, 6.1],
      apparent_temperature: [0.5, 3.8],
      relative_humidity_2m: [55, 45],
      dew_point_2m: [-3.0, -2.5],
      precipitation_probability: [5, 10],
      weather_code: [2, 3],
      wind_speed_10m: [18.0, 12.0],
      uv_index: [0.5, 1.5],
      visibility: [16000, 16000],
      is_day: [1, 1]
    },
    daily: {
      time: ['2026-12-20'],
      weather_code: [3],
      temperature_2m_max: [10],
      temperature_2m_min: [-2],
      precipitation_probability_max: [10],
      precipitation_sum: [0],
      wind_speed_10m_max: [18],
      uv_index_max: [3],
      sunrise: ['2026-12-20T07:17'],
      sunset: ['2026-12-20T16:39']
    }
  };

  const parsed = api.parseOpenMeteoPayload(mockPayload);
  assert.equal(parsed.current.pressure, 1016.4);
  assert.equal(api.classifyBarometricPressure(Math.round(parsed.current.pressure)), 'Standard · Steady');
  // NOW hourly slot must match live current observation
  assert.equal(parsed.hourly[0].tempC, 5.0);
  assert.equal(parsed.hourly[0].windKmh, 8.0);
  assert.equal(parsed.hourly[0].feelsC, 2.2);
  // Subsequent hour stays untouched
  assert.equal(parsed.hourly[1].tempC, 6.1);
});

test('getLunarPhase: returns complete, non-truncated phase names', () => {
  const phase = api.getLunarPhase(new Date('2026-12-20T12:00:00Z'));
  assert.ok(phase.length > 5);
  assert.ok(!/\b(Gib|Cres|Qtr)\b/.test(phase), `Unexpected abbreviated lunar phase: ${phase}`);
});

test('offline weather cache: round-trip rehydrates Date objects cleanly', () => {
  const loc = { name: 'Denver', lat: 39.7392, lon: -104.9903 };
  const sampleWeather = {
    current: { tempC: 5.0, humidity: 47, windKmh: 8, isDay: true, uv: 1 },
    hourly: [{ isoTime: '2026-12-20T07:00', time: new Date('2026-12-20T07:00'), tempC: 5.0 }],
    daily: [{ isoDate: '2026-12-20', date: new Date('2026-12-20T12:00:00Z'), maxTempC: 10, minTempC: -2 }]
  };
  api.saveWeatherCache(loc, sampleWeather, { us_aqi: 42 });
  const loaded = api.loadWeatherCache(loc);
  assert.ok(loaded && loaded.weather, 'Expected cached weather to load');
  assert.equal(loaded.weather.current.tempC, 5.0);
  assert.equal(loaded.airQuality.us_aqi, 42);
  assert.ok(loaded.weather.hourly[0].time instanceof Date);
  assert.ok(loaded.weather.daily[0].date instanceof Date);
});

test('offline weather cache: rejects expired (>6h) and malformed/corrupt storage', () => {
  const loc = { name: 'Denver', lat: 39.7392, lon: -104.9903 };
  const expired = api.loadWeatherCache(loc, Date.now() + (7 * 60 * 60 * 1000));
  assert.equal(expired, null, 'Cache older than 6h must expire');

  // Corrupt JSON torture test
  globalThis.localStorage.setItem('pawcast_weather_cache_v1', '{broken-json!!!');
  assert.equal(api.loadWeatherCache(loc), null, 'Corrupt JSON must return null safely');

  // LRU eviction cap (saving 12 cities keeps at most 8)
  for (let i = 0; i < 12; i++) {
    api.saveWeatherCache(
      { name: `City${i}`, lat: 10 + i, lon: 20 + i },
      { current: { tempC: i }, hourly: [], daily: [] },
      null
    );
  }
  const rawStore = JSON.parse(globalThis.localStorage.getItem('pawcast_weather_cache_v1'));
  assert.ok(Object.keys(rawStore).length <= 8, `Expected <= 8 cached cities, got ${Object.keys(rawStore).length}`);
});

test('evaluatePackVerdicts: flags Coat Advised for small dog at 34F while double coat is Good', () => {
  const dogs = [
    { id: 'max', name: 'Max', size: 'medium', coat: 'double', snout: 'normal', age: 'adult', allergy: 'normal' },
    { id: 'bella', name: 'Bella', size: 'small', coat: 'short', snout: 'brachy', age: 'adult', allergy: 'sensitive' }
  ];
  const cur34F = { tempC: 1.1, humidity: 55, windKmh: 8, isDay: true, uv: 1 };
  const verdicts = api.evaluatePackVerdicts(dogs, cur34F, null);
  assert.equal(verdicts.length, 2);
  assert.equal(verdicts[0].level, 'yellow');
  assert.notEqual(verdicts[0].tag, 'Good');
  assert.equal(verdicts[1].level, 'yellow');
  assert.notEqual(verdicts[1].tag, 'Good');
  const stormPack = api.evaluatePackVerdicts(dogs, { tempC: 12, humidity: 50, windKmh: 8, isDay: true, uv: 1, weatherCode: 95, pop: 10 }, { profile: { hasLiveAqi: true, usAqi: 30, maxScore: 1 } });
  assert.equal(stormPack[0].level, 'red');
  assert.notEqual(stormPack[0].tag, 'Good');
  const airPack = api.evaluatePackVerdicts(dogs, { tempC: 12, humidity: 50, windKmh: 8, isDay: true, uv: 1, weatherCode: 0, pop: 0 }, { profile: { hasLiveAqi: true, usAqi: 160, maxScore: 1 } });
  assert.equal(airPack[0].level, 'red');
  assert.notEqual(airPack[0].tag, 'Good');
});

test('evaluatePackVerdicts: 50-dog stress test & malformed entry resilience', () => {
  const hugePack = [null, {}, { id: 'bad' }];
  for (let i = 0; i < 50; i++) {
    hugePack.push({
      id: `dog-${i}`,
      name: `Dog ${i}`,
      size: i % 3 === 0 ? 'small' : 'medium',
      coat: i % 2 === 0 ? 'short' : 'double',
      snout: i % 5 === 0 ? 'brachy' : 'normal',
      age: 'adult',
      allergy: i % 4 === 0 ? 'sensitive' : 'normal'
    });
  }
  const t0 = Date.now();
  const res = api.evaluatePackVerdicts(hugePack, { tempC: 26, humidity: 65, windKmh: 6, isDay: true, uv: 4 }, { profile: { maxScore: 5.0 } });
  const elapsed = Date.now() - t0;
  assert.equal(res.length, 50, 'Malformed entries must be skipped safely');
  assert.ok(elapsed < 100, `50-dog evaluation should be fast (<100ms), took ${elapsed}ms`);
});

test('formatAtisForSpeech: expands aviation shorthand for VHF speech synthesis', () => {
  const raw = 'DEN ARR INFO B 1453Z. 16011KT 10SM BKN150 A2990. EXPC ILS RWY 16R.';
  const spoken = api.formatAtisForSpeech(raw);
  assert.ok(spoken.includes('Information Bravo'), `Expected Information Bravo, got: ${spoken}`);
  assert.ok(spoken.includes('1453 Zulu'));
  assert.ok(spoken.includes('wind 160 at 11 knots'));
  assert.ok(spoken.includes('10 statute miles visibility'));
  assert.ok(spoken.includes('altimeter 2 9 9 0'));
  assert.ok(spoken.includes('Runway 16R'));
});

test('inferFlightCategoryFromMetar: classifies VFR, MVFR, IFR, LIFR accurately', () => {
  assert.equal(api.inferFlightCategoryFromMetar('KBJC 201245Z 24006KT 10SM CLR 12/M12 A2988'), 'VFR');
  assert.equal(api.inferFlightCategoryFromMetar('KDEN 201245Z 18012KT 4SM BKN020 04/01 A2992'), 'MVFR');
  assert.equal(api.inferFlightCategoryFromMetar('KJFK 201245Z 09015KT 2SM OVC008 06/05 A2975'), 'IFR');
  assert.equal(api.inferFlightCategoryFromMetar('KSFO 201245Z 28008KT 1/2SM VV002 10/10 A3001'), 'LIFR');
});

test('decodeMetarSummary: decodes US inHg, international QNH, gusts, VRB & malformed input', () => {
  const us = api.decodeMetarSummary('KDEN 201453Z 29014G22KT 10SM BKN150 03/M08 A2990');
  assert.equal(us.wind, '290° @ 14 kt (G22)');
  assert.equal(us.visibility, '10 SM');
  assert.equal(us.sky, 'Broken 15,000 ft');
  assert.equal(us.altimeter, '29.90 inHg');

  const uk = api.decodeMetarSummary('METAR EGKB 201450Z VRB04KT 9999 -DZ OVC010 07/06 Q0996');
  assert.equal(uk.wind, 'Variable 4 kt');
  assert.equal(uk.visibility, '10+ km');
  assert.equal(uk.sky, 'Overcast 1,000 ft');
  assert.equal(uk.altimeter, '996 hPa (QNH)');

  const empty = api.decodeMetarSummary(null);
  assert.equal(empty.wind, '—');
  assert.equal(empty.altimeter, '—');
});

test('computeSolarDaylightMetrics: handles pre-dawn, midday, golden hour, post-sunset & malformed', () => {
  const rise = '2026-12-20T07:00:00';
  const set = '2026-12-20T17:00:00';
  const predawn = api.computeSolarDaylightMetrics(rise, set, new Date('2026-12-20T06:00:00'));
  assert.equal(predawn.phase, 'predawn');
  assert.equal(predawn.progress, 0);

  const midday = api.computeSolarDaylightMetrics(rise, set, new Date('2026-12-20T12:00:00'));
  assert.equal(midday.phase, 'day');
  assert.equal(midday.progress, 0.5);
  assert.ok(midday.statusText.includes('5h 0m daylight left'));

  const golden = api.computeSolarDaylightMetrics(rise, set, new Date('2026-12-20T16:30:00'));
  assert.equal(golden.phase, 'golden');

  const night = api.computeSolarDaylightMetrics(rise, set, new Date('2026-12-20T19:00:00'));
  assert.equal(night.phase, 'night');
  assert.equal(night.progress, 1);

  assert.equal(api.computeSolarDaylightMetrics(null, set), null);
});

test('buildWalkBriefText: formats crisp shareable brief with pack verdicts', () => {
  const saf = api.calculateDualSafetyIndex(1.1, 55, 8, true, 1);
  const txt = api.buildWalkBriefText(
    { name: 'New York' },
    { tempC: 1.1, feelsC: -2.5 },
    saf,
    { name: 'Max' },
    [{ name: 'Max', tag: 'Good' }, { name: 'Bella', tag: 'Coat Advised' }],
    'NOW',
    'imperial'
  );
  assert.ok(txt.includes('PawCast (v6.1.2) — New York'));
  assert.ok(txt.includes('Pack Check: Max (Good) · Bella (Coat Advised)'));
  assert.ok(txt.includes('Checking official alerts') || txt.includes('Best Window: Wait') || txt.includes('Best Window: NOW'));
  assert.ok(!txt.includes('Good to walk') || txt.includes('Checking official alerts'));
});

test('parseNwsAlerts: sorts Extreme/Severe first, filters expired/test & handles malformed payloads', () => {
  const now = Date.parse('2026-12-20T18:00:00Z');
  const mock = {
    features: [
      { properties: { status: 'Actual', event: 'Wind Advisory', severity: 'Moderate', headline: 'Wind Advisory until 9PM', expires: '2026-12-21T02:00:00Z' } },
      { properties: { status: 'Actual', event: 'Excessive Heat Warning', severity: 'Extreme', headline: 'Dangerous heat', expires: '2026-12-21T00:00:00Z' } },
      { properties: { status: 'Actual', event: 'Expired Frost Advisory', severity: 'Minor', headline: 'Old', expires: '2026-12-20T12:00:00Z' } },
      { properties: { status: 'Test', event: 'Test Alert', severity: 'Extreme', headline: 'Ignore me', expires: '2026-12-21T00:00:00Z' } }
    ]
  };
  const parsed = api.parseNwsAlerts(mock, now);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].event, 'Excessive Heat Warning');
  assert.equal(parsed[1].event, 'Wind Advisory');
  assert.deepEqual(api.parseNwsAlerts(null, now), []);
});

test('evaluateWalkDurationOutlook: flags sunset crossing, rising rain & hot asphalt for 60m walks', () => {
  const pet = { name: 'Max', size: 'medium', coat: 'double', snout: 'normal', age: 'adult', allergy: 'normal' };
  const baseCur = { tempC: 15, humidity: 50, windKmh: 8, isDay: true, uv: 2, pop: 5 };
  const safeHourly = [baseCur, { tempC: 15, humidity: 50, windKmh: 8, isDay: true, uv: 2, pop: 10 }];

  const safe15 = api.evaluateWalkDurationOutlook(15, baseCur, safeHourly, '2026-12-20T17:00:00', pet, new Date('2026-12-20T14:00:00'));
  assert.equal(safe15.level, 'green');
  assert.ok(safe15.text.includes('15-min walk stays steady'));

  const crossesSunset = api.evaluateWalkDurationOutlook(60, baseCur, safeHourly, '2026-12-20T17:00:00', pet, new Date('2026-12-20T16:30:00'));
  assert.equal(crossesSunset.level, 'yellow');
  assert.ok(crossesSunset.text.includes('crosses sunset'));

  const rainHourly = [baseCur, { tempC: 15, humidity: 80, windKmh: 12, isDay: true, uv: 1, pop: 70 }];
  const rainy60 = api.evaluateWalkDurationOutlook(60, baseCur, rainHourly, null, pet, new Date('2026-12-20T14:00:00'));
  assert.equal(rainy60.level, 'yellow');
  assert.ok(rainy60.text.includes('rain chance rises to 70%'));

  const hotHourly = [baseCur, { tempC: 32, humidity: 45, windKmh: 3, isDay: true, uv: 9, pop: 0 }];
  const hot60 = api.evaluateWalkDurationOutlook(60, baseCur, hotHourly, null, pet, new Date('2026-12-20T12:00:00'));
  assert.equal(hot60.level, 'red');
  assert.ok(hot60.text.includes('burn risk'));
});

test('Charlie state uses heat art only for heat and hides art for other caution', () => {
  const petCur = { pop: 0, weatherCode: 0 };
  assert.equal(api.charlieStateFor({ tempF: 70, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 78 } }, petCur, null), 'happy');
  assert.equal(api.charlieStateFor({ tempF: 92, pawStatus: 'yellow', heatStatus: 'green', surfaces: { asphaltF: 112 } }, petCur, null), 'heat');
  assert.equal(api.charlieStateFor({ tempF: 40, pawStatus: 'yellow', heatStatus: 'green', surfaces: { asphaltF: 42 } }, petCur, null), null);
  assert.equal(api.charlieStateFor({ tempF: 60, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 64 } }, { pop: 70, weatherCode: 61 }, null), 'rain');
});

test('official alerts override walk wording, including order, expiry, and missing feeds', () => {
  const pet = { name: 'Max' };
  const now = Date.parse('2026-12-30T18:00:00Z');
  const tornado = { event: 'Tornado Warning', severity: 'Severe', rank: 3, onset: '2026-12-30T17:00:00Z', expires: '2026-12-30T19:00:00Z' };
  const heat = { event: 'Excessive Heat Warning', severity: 'Severe', rank: 3, onset: '2026-12-30T17:30:00Z', expires: '2026-12-30T22:00:00Z' };
  const wind = { event: 'Wind Advisory', severity: 'Moderate', rank: 2, onset: '2026-12-30T17:00:00Z', expires: '2026-12-30T21:00:00Z' };
  const frost = { event: 'Frost Advisory', severity: 'Minor', rank: 1, onset: '2026-12-30T17:00:00Z', expires: '2026-12-30T20:00:00Z' };
  const later = { event: 'Tornado Watch', severity: 'Severe', rank: 3, onset: '2026-12-30T20:00:00Z', expires: '2026-12-31T02:00:00Z' };

  const severe = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [tornado] });
  assert.equal(severe.headline, 'Tornado Warning · Keep Max inside');
  const watchNow = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [{ event: 'Tornado Watch', severity: 'Severe', rank: 3, onset: '2026-12-30T17:00:00Z', expires: '2026-12-30T22:00:00Z' }] });
  assert.match(watchNow.headline, /Stay close to home/);
  assert.doesNotMatch(watchNow.headline, /Keep Max inside/);
  assert.doesNotMatch(api.alertActionFor('Special Weather Service Notice', 'Max', 1), /\bice\b/);
  assert.match(api.alertActionFor('Special Weather Service Notice', 'Max', 1), /Check conditions/);
  assert.match(api.alertActionFor('Wind Advisory', 'Max', 2), /Limit time outside/);
  assert.doesNotMatch(api.alertActionFor('Wind Advisory', 'Max', 2), /inside until/);
  assert.equal(severe.blocksGood, true);
  assert.equal(severe.charlie, null);

  const heatMsg = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [heat] });
  assert.match(heatMsg.headline, /Excessive Heat Warning/);
  assert.match(heatMsg.headline, /shade/);

  const multi = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [frost, wind, tornado] });
  assert.match(multi.headline, /Tornado Warning/);

  const moderate = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [wind] });
  assert.match(moderate.headline, /Wind Advisory/);
  assert.doesNotMatch(moderate.headline, /Good to walk/);

  const minor = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [frost] });
  assert.match(minor.headline, /Frost Advisory/);
  assert.doesNotMatch(minor.headline, /Good to walk/);

  const future = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [later] });
  assert.equal(future.blocksGood, false);
  assert.match(future.note, /starts/);
  assert.match(future.note, /Not in effect yet/);
  assert.doesNotMatch(future.note, /Keep Max inside/);
  const far = api.getAlertWalkOverride(pet, now, { state: 'ready', alerts: [{ event: 'Tornado Watch', severity: 'Severe', rank: 3, onset: '2027-01-02T20:00:00Z', expires: '2027-01-03T02:00:00Z' }] });
  assert.equal(far.blocksGood, false);
  assert.match(far.note, /Jan/);

  const expired = api.getAlertWalkOverride(pet, Date.parse('2026-12-30T19:30:00Z'), { state: 'ready', alerts: [tornado] });
  assert.equal(expired, null);

  assert.equal(api.getAlertWalkOverride(pet, now, { state: 'loading', alerts: [] }).headline, 'Checking official alerts…');
  assert.match(api.getAlertWalkOverride(pet, now, { state: 'unavailable', alerts: [] }).headline, /Weather alerts unavailable/);
  const outside = api.getAlertWalkOverride(pet, now, { state: 'unsupported', alerts: [] });
  assert.equal(outside.blocksGood, false);
  assert.match(outside.note, /not covered/);

  const mild = { tempF: 55, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 55 } };
  const ready = { state: 'ready', alerts: [] };
  assert.equal(
    api.formatWalkIndicator(pet, mild, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }, ready),
    'Good to walk Max · Pavement ~55°F (est.)'
  );
  assert.equal(
    api.formatWalkIndicator(pet, mild, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }),
    'Checking official alerts…'
  );

  const hot = { tempF: 97, pawStatus: 'red', heatStatus: 'red', surfaces: { asphaltF: 156 } };
  const heatAdvisory = { event: 'Heat Advisory', severity: 'Moderate', rank: 2, onset: new Date(Date.now() - 3600000).toISOString(), expires: new Date(Date.now() + 3600000).toISOString() };
  const combined = api.getCombinedWalkStatus(pet, hot, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [heatAdvisory] });
  assert.equal(combined.level, 'red');
  assert.match(combined.headline, /Too hot to walk Max/);
  assert.match(combined.headline, /Heat Advisory/);

  const unavailableHot = api.getCombinedWalkStatus(pet, hot, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }, { state: 'unavailable', alerts: [] });
  assert.equal(unavailableHot.level, 'red');
  assert.match(unavailableHot.headline, /Too hot to walk Max/);
  assert.match(unavailableHot.headline, /Weather alerts unavailable/);

  const keptAlert = { ...tornado, onset: new Date(Date.now() - 600000).toISOString(), expires: '2099-01-01T00:00:00Z', ends: '2099-01-01T00:00:00Z' };
  const kept = api.getCombinedWalkStatus(pet, mild, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }, { state: 'unavailable', alerts: [keptAlert], lastKnownAt: Date.now() });
  assert.match(kept.headline, /Tornado Warning/);
  assert.match(kept.headline, /Last known/);
  assert.match(kept.headline, /Weather alerts unavailable/);

  const farToday = api.getCombinedWalkStatus(pet, mild, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [{ event: 'Tornado Watch', severity: 'Severe', rank: 3, onset: '2027-01-02T20:00:00Z', expires: '2027-01-03T02:00:00Z' }] });
  assert.equal(farToday.level, 'green');
  assert.match(farToday.headline, /Good to walk Max/);
  assert.match(farToday.headline, /Not in effect yet/);

  const stillOn = api.parseNwsAlerts({
    features: [{ properties: { status: 'Actual', event: 'Tornado Warning', severity: 'Severe', headline: 'Tornado Warning', onset: '2026-12-30T17:00:00Z', expires: '2026-12-30T17:30:00Z', ends: '2026-12-30T19:00:00Z' } }]
  }, now);
  assert.equal(stillOn.length, 1);
});

test('alerts that start soon change walk length, wording, and later marks', () => {
  const pet = { name: 'Max' };
  const now = Date.parse('2026-12-30T15:38:00Z');
  const mild = { tempF: 64, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 76 } };
  const air = { profile: { hasLiveAqi: true, usAqi: 35 } };
  const cur = { weatherCode: 0, pop: 0 };
  const in20 = { event: 'Tornado Warning', severity: 'Extreme', rank: 4, onset: '2026-12-30T15:58:00Z', ends: '2026-12-30T17:00:00Z', expires: '2026-12-30T17:00:00Z' };
  const feed20 = { state: 'ready', alerts: [in20] };
  const soon = api.getCombinedWalkStatus(pet, mild, air, cur, feed20, now);
  assert.equal(soon.level, 'red');
  assert.equal(soon.blocksGood, true);
  assert.match(soon.headline, /Tornado Warning starts/);
  assert.match(soon.headline, /Be inside before then/);
  assert.doesNotMatch(soon.headline, /Good to walk/);
  assert.equal(api.walkDurationAlertLevel(15, now, feed20).carefree, false);
  assert.equal(api.walkDurationAlertLevel(15, now, feed20).level, 'green');
  assert.equal(api.walkDurationAlertLevel(30, now, feed20).level, 'red');
  assert.equal(api.walkDurationAlertLevel(60, now, feed20).level, 'red');

  const in50 = { ...in20, onset: '2026-12-30T16:28:00Z' };
  const feed50 = { state: 'ready', alerts: [in50] };
  const laterSoon = api.getCombinedWalkStatus(pet, mild, air, cur, feed50, now);
  assert.doesNotMatch(laterSoon.headline, /Good to walk/);
  assert.equal(api.walkDurationAlertLevel(15, now, feed50).level, 'green');
  assert.equal(api.walkDurationAlertLevel(30, now, feed50).carefree, false);
  assert.equal(api.walkDurationAlertLevel(60, now, feed50).level, 'red');

  const inTwoHours = { ...in20, onset: '2026-12-30T17:38:00Z', ends: '2026-12-30T19:00:00Z', expires: '2026-12-30T19:00:00Z' };
  const twoHour = api.getCombinedWalkStatus(pet, mild, air, cur, { state: 'ready', alerts: [inTwoHours] }, now);
  assert.equal(twoHour.level, 'green');
  assert.match(twoHour.headline, /Good to walk Max/);
  assert.match(twoHour.headline, /Not in effect yet/);
  assert.equal(api.walkDurationAlertLevel(60, now, { state: 'ready', alerts: [inTwoHours] }).carefree, true);

  const hot = { tempF: 97, pawStatus: 'red', heatStatus: 'red', surfaces: { asphaltF: 156 } };
  const hotSoon = api.getCombinedWalkStatus(pet, hot, air, cur, feed20, now);
  assert.equal(hotSoon.level, 'red');
  assert.match(hotSoon.headline, /Too hot to walk Max/);
  assert.match(hotSoon.headline, /Tornado Warning/);
});

test('current hour follows a soon alert even when the alert starts in the next clock hour', () => {
  const hour = {
    time: new Date('2026-12-30T15:00:00Z'),
    tempC: 18,
    humidity: 45,
    windKmh: 8,
    isDay: true,
    uv: 2,
    weatherCode: 0,
    pop: 0
  };
  const laterHour = { ...hour, time: new Date('2026-12-30T19:00:00Z') };
  const now = Date.parse('2026-12-30T15:47:00Z');
  const nextHourAlert = {
    event: 'Tornado Warning',
    severity: 'Extreme',
    rank: 4,
    onset: '2026-12-30T16:07:00Z',
    ends: '2026-12-30T18:00:00Z',
    expires: '2026-12-30T18:00:00Z'
  };
  const sameHourAlert = { ...nextHourAlert, onset: '2026-12-30T15:55:00Z' };
  const wind = { ...nextHourAlert, event: 'Wind Advisory', severity: 'Moderate', rank: 2 };
  const nextFeed = { state: 'ready', alerts: [nextHourAlert] };
  const sameFeed = { state: 'ready', alerts: [sameHourAlert] };
  const windFeed = { state: 'ready', alerts: [wind] };

  assert.equal(api.hourWalkLevel(hour, 0, nextFeed, now), 'red');
  assert.equal(api.hourWalkLevel(laterHour, 2, nextFeed, now), 'green');
  assert.equal(api.hourWalkLevel(hour, 0, sameFeed, now), 'red');
  assert.equal(api.hourWalkLevel(hour, 0, windFeed, now), 'yellow');

  const beforeMark = Date.parse('2026-12-30T15:06:00Z');
  const afterMark = Date.parse('2026-12-30T15:08:00Z');
  const hourAtMark = { ...hour, time: new Date('2026-12-30T15:00:00Z') };
  assert.equal(api.hourWalkLevel(hourAtMark, 0, nextFeed, beforeMark), 'green');
  assert.equal(api.hourWalkLevel(hourAtMark, 0, nextFeed, afterMark), 'red');
});

test('storm and unhealthy air set a warning level, not a green walk state', () => {
  const pet = { name: 'Max' };
  const ready = { state: 'ready', alerts: [] };
  const mild = { tempF: 55, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 55 } };
  const storm = api.getCombinedWalkStatus(pet, mild, { profile: { hasLiveAqi: true, usAqi: 30 } }, { weatherCode: 95, pop: 20 }, ready);
  assert.equal(storm.level, 'red');
  assert.match(storm.headline, /Storm nearby/);
  assert.equal(api.charlieStateFor(mild, { weatherCode: 95, pop: 20 }, { profile: { hasLiveAqi: true, usAqi: 30, maxScore: 1 } }), null);
  const air = api.getCombinedWalkStatus(pet, mild, { profile: { hasLiveAqi: true, usAqi: 160 } }, { weatherCode: 0, pop: 0 }, ready);
  assert.equal(air.level, 'red');
  assert.match(air.headline, /AQI 160/);
  assert.notEqual(air.level, 'green');
});

test('walk indicator names the cause and the action without changing thresholds', () => {
  const pet = { name: 'Max' };
  const base = { tempF: 72, pawStatus: 'green', heatStatus: 'green', surfaces: { asphaltF: 78 } };
  assert.equal(
    api.formatWalkIndicator(pet, { ...base, tempF: 97, pawStatus: 'red', heatStatus: 'red', surfaces: { asphaltF: 156 } }, { profile: { hasLiveAqi: true, usAqi: 32 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [] }),
    'Too hot to walk Max · Pavement ~156°F (est.). Use grass or shade.'
  );
  const heatOnly = api.formatWalkIndicator(pet, { tempF: 92, pawStatus: 'green', heatStatus: 'red', surfaces: { asphaltF: 98 } }, { profile: { hasLiveAqi: true, usAqi: 32 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [] });
  assert.match(heatOnly, /Too hot for Max/);
  assert.match(heatOnly, /Air 92°F/);
  assert.doesNotMatch(heatOnly, /Pavement/);
  const cold = api.formatWalkIndicator(pet, { tempF: 15, pawStatus: 'red', heatStatus: 'yellow', surfaces: { asphaltF: 18 } }, { profile: { hasLiveAqi: true, usAqi: 32 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [] });
  assert.match(cold, /Too cold to walk Max/);
  assert.match(cold, /booties/);
  assert.doesNotMatch(cold, /Too hot/);
  const storm = api.formatWalkIndicator(pet, base, { profile: { hasLiveAqi: true, usAqi: 32 } }, { weatherCode: 95, pop: 40 }, { state: 'ready', alerts: [] });
  assert.match(storm, /Storm nearby/);
  assert.match(storm, /inside/);
  const air = api.formatWalkIndicator(pet, base, { profile: { hasLiveAqi: true, usAqi: 120 } }, { weatherCode: 0, pop: 0 }, { state: 'ready', alerts: [] });
  assert.match(air, /Air is unhealthy for Max/);
  assert.match(air, /AQI 120/);
  assert.doesNotMatch(air, /Pavement/);
  assert.equal(api.formatWalkIndicator(null, null, null, null, { state: 'ready', alerts: [] }), 'No data · Walk conditions unavailable');
});

test('v6 helpers: rain countdown, paw dial, and gear stay honest with missing data', () => {
  const emptyRain = api.rainCountdown(null);
  assert.equal(emptyRain.label, '—');
  const dial = api.pawDialState({ tempF: 88, surfaces: { asphaltF: 128 } });
  assert.ok(/Burn risk/.test(dial.label));
  const gear = api.gearForDog(
    { name: 'Bella', size: 'small', coat: 'short', snout: 'brachy', allergy: 'sensitive', age: 'adult' },
    { tempF: 86, heatStatus: 'yellow', surfaces: { asphaltF: 120 } },
    { profile: { maxScore: 5.2 } }
  );
  assert.ok(gear.some((g) => /booties|Shaded|Cooling|Paw wipe/i.test(g.title)));
});

test('version QC parity: PAWCAST_VERSION matches across app.js, weather.html, and pawcast.html', () => {
  const fs = require('node:fs');
  const ver = api.PAWCAST_VERSION;
  assert.ok(/^v\d+\.\d+\.\d+$/.test(ver), `Expected semver tag, got ${ver}`);
  const weatherHtml = fs.readFileSync(path.resolve(__dirname, '..', 'weather.html'), 'utf8');
  const pawcastHtml = fs.readFileSync(path.resolve(__dirname, '..', 'pawcast.html'), 'utf8');
  assert.ok(weatherHtml.includes(`>${ver}<`), `weather.html must display ${ver}`);
  assert.ok(pawcastHtml.includes(`>${ver}<`), `pawcast.html must display ${ver}`);
});

test('pawcast.html standalone bundle integrity (inlined CSS/JS, no dangling links)', () => {
  const fs = require('node:fs');
  const bundlePath = path.resolve(__dirname, '..', 'pawcast.html');
  assert.ok(fs.existsSync(bundlePath), 'pawcast.html must exist');
  const html = fs.readFileSync(bundlePath, 'utf8');
  assert.ok(!/<link[^>]+href=["']styles\.css["']/.test(html), 'styles.css should be inlined in pawcast.html');
  assert.ok(!/<script[^>]+src=["']app\.js["']/.test(html), 'app.js should be inlined in pawcast.html');
  assert.ok(html.includes('pressure_msl'), 'pawcast.html must include sea-level pressure fix');
  assert.ok(html.includes('getWalkWindowCautionLabel'), 'pawcast.html must include cold walk window fix');
  assert.ok(html.includes('hourly-reticle-layer'), 'pawcast.html must include Pass 3 SVG waveform scrubber');
});

console.log(`\nAll ${passed} tests passed.`);
