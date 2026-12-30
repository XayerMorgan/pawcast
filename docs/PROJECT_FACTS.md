# PawCast — Project Facts & Technical Reference

This document records the architecture, data sources, formulas, storage, and deploy layout of **PawCast v6.0.0**.

---

## 1. Project Summary

| Property | Value |
| :--- | :--- |
| **Project Name** | PawCast |
| **Version** | `v6.0.0` |
| **Engine Revision** | Rev 6.0 |
| **Repository** | `https://github.com/XayerMorgan/pawcast` |
| **Live site** | `https://pawcast-xm.netlify.app/` (manual deploy; site is not linked to this repo) |
| **Application Type** | Client-side static web app |
| **Source page** | `weather.html` (not generated) |
| **Generated bundle** | `pawcast.html` via `build_single_html.py` |
| **Core Stack** | HTML5, CSS3, vanilla ES6+ |
| **External Runtime Libraries** | Leaflet `1.9.4` from Unpkg with SRI hashes |
| **First-run location** | None. The app asks for GPS or a city search. |
| **Default Dog Roster** | `Max` (Medium, Double Coat, Standard Snout, Normal Allergy, Adult) and `Bella` (Small, Short Coat, Brachycephalic, Allergy-Sensitive, Adult) |
| **Publish directory** | `site/` (built by `scripts/prepare_site.py`; excludes `docs/`) |
| **Functions directory** | `netlify/functions` |

---

## 2. File Inventory

| File | Approx. Size | Responsibility |
| :--- | :--- | :--- |
| `weather.html` | ~75 KB (1,240 lines) | Source markup, landmarks, v6 stages, dialogs, allergen guide |
| `styles.css` | ~103 KB (4,774 lines) | Type scale, v6 layout, reduced-motion rules |
| `app.js` | ~239 KB (5,827 lines) | Telemetry, pavement/heat/allergy models, radar, ATIS, Charlie desk |
| `pawcast.html` | ~837 KB | Generated single-file bundle |
| `sw.js` | ~2 KB | Network-first shell cache `pawcast-shell-v11` |
| `logo-96.webp` | 1.5 KB | 96×96 header mark, precached |
| `assets/charlie/*.webp` | ~19–25 KB each | Transparent Charlie sprites |
| `field_station_day.webp` | ~106 KB | Day hero backdrop |
| `field_station_night.webp` | ~82 KB | Night hero backdrop |
| `netlify/functions/atis.mjs` | ~5 KB | FAA D-ATIS + NOAA METAR function |

---

## 3. External APIs & Endpoints

1. **Open-Meteo Forecast** — `https://api.open-meteo.com/v1/forecast`
2. **NOAA NWS** — `https://api.weather.gov/points/{lat},{lon}` and active alerts
3. **Open-Meteo Air Quality (CAMS)** — `https://air-quality-api.open-meteo.com/v1/air-quality`
4. **Open-Meteo Geocoding** — `https://geocoding-api.open-meteo.com/v1/search`
5. **RainViewer** — `https://api.rainviewer.com/public/weather-maps.json`
6. **ATIS function** — `/.netlify/functions/atis?lat=&lon=`
7. **Esri Dark Gray** tiles for the radar map

**CAMS** is the Copernicus Atmosphere Monitoring Service. **AQI** is the US EPA Air Quality Index. **ATIS** is Automatic Terminal Information Service. **UV** is ultraviolet index.

---

## 4. Core Algorithms

### 4.1 Pavement model (`calculateSurfaceTemps`)
- Daytime UV multiplier: UV 1–2 → 0.20, UV 3–5 → 0.55, UV 6–8 → 0.85, UV 9+ → 1.00. Night or UV 0 → 0.
- **Asphalt °F:** `round(tempF + max(0, 60 * solarHeatMultiplier - 0.2 * windMph))`, floored at air temperature.
- Peak sun-add is **+60°F**, matching the cited AAHA 40–60°F asphalt-over-air range. The old +45°F cap is no longer used.
- **Lawn °F:** `round(tempF - (isDay ? 2 : 4))`. There is no 35°F floor.
- Bands: caution at 105°F asphalt, burn risk at 125°F, chilly ground below 32°F air, freeze hazard below 20°F air.

### 4.2 Heat comfort (`calculateDualSafetyIndex`)
- Heat index uses the NWS Rothfusz regression (`computeNwsHeatIndexF`).
- Dog offsets: brachycephalic +5°F, double or dark coat +3°F, small size +2°F, puppy or senior +2°F.

### 4.3 Pollen and AQI
- Four 0–10 channels: grass, tree, weed, mold.
- Live CAMS pollen is used when present; otherwise a seasonal estimate labeled Est.
- Missing AQI stays unavailable. The walk verdict does not claim comfortable air in that case.

---

## 5. Browser Storage

| Key | Description |
| :--- | :--- |
| `pawcast_location` | Active city. Absent on a true first run. |
| `pawcast_favorites` | Saved cities. Empty until the user saves one. |
| `pawcast_dogs` | Dog profiles |
| `pawcast_active_dog_id` | Active dog |
| `pawcast_units` | `imperial` or `metric` |
| `pawcast_source` | `openmeteo` or `nws` |
| `pawcast_refresh_interval` | Minutes, or `0` |

---

## 6. Deploy notes

`netlify.toml` builds `site/` with `python3 scripts/prepare_site.py`, publishes `site/`, and keeps functions in `netlify/functions`. `/` rewrites to `/weather.html`. The manifest is served as `application/manifest+json`.

`docs/` stays in the repository and is not copied into `site/`. A manual publish of `pawcast-xm` must upload `site/` plus `netlify/functions/atis.mjs`. Merging to GitHub does not deploy while the Netlify site remains unlinked.

---

## 7. Accessibility notes

Type tokens are 12 / 13 / 14 / 16 / 20 / 26 / 34 / 60 px. Interactive targets are at least 24×24 CSS px. Heat, pollen, and timeline states use words as well as color. `prefers-reduced-motion` disables animation and press scaling.
