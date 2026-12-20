/**
 * PawCast Aviation Meteorology & Digital ATIS (D-ATIS) Serverless Function
 * Fetches nearest live METAR from NOAA AviationWeather.gov (global) and
 * live FAA Digital ATIS broadcast text from datis.clowd.io (US major airports).
 */

function haversineNm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 3440.065; // Earth radius in nautical miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchDatisForIcao(icao) {
  if (!icao || !/^[A-Z0-9]{4}$/.test(icao)) return null;
  try {
    const res = await fetch(`https://datis.clowd.io/api/${encodeURIComponent(icao)}`, {
      headers: { 'User-Agent': 'PawCastFieldStation/6.0' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    const valid = data
      .filter((item) => item && typeof item.datis === 'string' && item.datis.trim().length > 0)
      .map((item) => ({
        airport: item.airport || icao,
        type: item.type || 'combined',
        code: item.code || '',
        datis: item.datis.trim()
      }));
    return valid.length > 0 ? valid : null;
  } catch (_) {
    return null;
  }
}

export default async (req) => {
  const url = new URL(req.url);
  const lat = parseFloat(url.searchParams.get('lat'));
  const lon = parseFloat(url.searchParams.get('lon'));
  const requestedIcao = (url.searchParams.get('icao') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=120, s-maxage=120'
  };

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return new Response(JSON.stringify({ error: 'Missing valid lat/lon query parameters' }), {
      status: 400,
      headers
    });
  }

  try {
    // Query NOAA AviationWeather.gov METARs within ~45 nm bounding box
    const delta = 0.75;
    const bbox = `${(lat - delta).toFixed(3)},${(lon - delta).toFixed(3)},${(lat + delta).toFixed(3)},${(lon + delta).toFixed(3)}`;
    const awcUrl = `https://aviationweather.gov/api/data/metar?bbox=${bbox}&format=json`;
    const awcRes = await fetch(awcUrl, {
      headers: { 'User-Agent': 'PawCastFieldStation/6.0' },
      signal: AbortSignal.timeout(5500)
    });

    let stations = [];
    if (awcRes.ok) {
      const rawList = await awcRes.json();
      if (Array.isArray(rawList)) {
        stations = rawList
          .filter((s) => s && s.icaoId && s.rawOb && typeof s.lat === 'number' && typeof s.lon === 'number')
          .map((s) => ({
            icao: s.icaoId,
            name: s.name || s.icaoId,
            distanceNm: Math.round(haversineNm(lat, lon, s.lat, s.lon) * 10) / 10,
            fltCat: s.fltCat || 'VFR',
            rawMetar: s.rawOb,
            tempC: typeof s.temp === 'number' ? s.temp : null,
            dewpC: typeof s.dewp === 'number' ? s.dewp : null,
            wdir: s.wdir ?? null,
            wspd: s.wspd ?? null,
            wgst: s.wgst ?? null,
            visib: s.visib ?? null,
            altim: s.altim ?? null,
            obsTime: s.reportTime || null
          }))
          .sort((a, b) => a.distanceNm - b.distanceNm);
      }
    }

    // Deduplicate by ICAO (keep most recent/first)
    const seen = new Set();
    stations = stations.filter((s) => {
      if (seen.has(s.icao)) return false;
      seen.add(s.icao);
      return true;
    });

    const nearby = stations.slice(0, 6);
    const activeStation = requestedIcao
      ? (stations.find((s) => s.icao === requestedIcao) || nearby[0] || null)
      : (nearby[0] || null);

    // Try D-ATIS for the requested/active ICAO first, then check nearby US K/P-airports in parallel
    let datisEntries = null;
    let datisStation = null;

    if (requestedIcao) {
      datisEntries = await fetchDatisForIcao(requestedIcao);
      if (datisEntries) {
        datisStation = activeStation || { icao: requestedIcao, name: requestedIcao, distanceNm: null };
      }
    } else {
      const candidates = stations.filter((s) => /^K[A-Z]{3}$|^P[A-Z]{3}$/.test(s.icao)).slice(0, 8);
      if (candidates.length > 0) {
        const checks = await Promise.all(
          candidates.map(async (st) => ({ st, datis: await fetchDatisForIcao(st.icao) }))
        );
        const found = checks.find((c) => c.datis && c.datis.length > 0);
        if (found) {
          datisEntries = found.datis;
          datisStation = found.st;
        }
      }
    }

    return new Response(
      JSON.stringify({
        source: datisEntries ? 'FAA D-ATIS + NOAA AWC METAR' : 'NOAA AWC METAR',
        activeStation,
        datisStation,
        datis: datisEntries,
        nearbyAirports: nearby.map((s) => ({
          icao: s.icao,
          name: s.name,
          distanceNm: s.distanceNm,
          fltCat: s.fltCat
        }))
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Aviation telemetry temporarily unavailable', detail: String(err && err.message || err) }),
      { status: 502, headers }
    );
  }
};
