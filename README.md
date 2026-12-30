# PawCast — Local Weather, Live Radar, Air Quality & Dog Walk Field Station

![PawCast Logo](logo-96.webp)

**PawCast** (`v6.0.0`) is a zero-build, client-side meteorological field station hosted by Professor Charlie. It combines live Doppler radar, EPA air quality and aeroallergen estimates, NOAA NWS alerts, local aviation D-ATIS/METAR, and a canine walk/pavement safety desk. The v6 redesign keeps the Open-Meteo, NOAA, CAMS, RainViewer, and Netlify ATIS data engine, and puts asphalt-versus-lawn surface temperature, the 7-second paw test, walk plan, and pack traits on the main stage.

---

## Key Capabilities

- **Professor Charlie host** — A white fluffy dog professor appears on Overview, Pack, Air & Pollen, and Radar & ATIS, with happy, caution, heat, rain, and sniff states. Labels and numbers stay in HTML.
- **Walk & Pavement Atlas** — Asphalt versus lawn surface estimates, a 7-second paw-test dial, 15/30/60-minute Walk Plan, and a 24-hour walk-safety timeline with words on every hour.
- **Pack Profile & Walk Gear Deck** — Dog cards show size, coat, snout, age, and allergy traits, and those traits change gear advice such as booties, shade, or a paw-wipe kit.
- **Current Weather Hero & Atmospheric Summary** — Live temperature, daily high/low, sky condition, geographic coordinates, dynamic day/night illustrated backdrops, feels-like temperature, humidity & dew point, wind & gusts, sunrise/sunset times, and a one-click real-time allergy/AQI status bar.
- **Thermodynamic Pavement & Dog Walk Check** — Estimates sun-baked asphalt and lawn surface temperatures from ambient air temperature, UV solar irradiance, day/night state, and wind cooling, flagging freeze/road-salt hazards (`< 32°F`), warm blacktop (`≥ 105°F`), and paw-burn danger (`≥ 125°F`).
- **Instant Walk Verdict, Multi-Dog Pack Check & 1-Click Copy Brief** — One-glance walkability banner with live air/pavement readouts, 1-click **Best Window** jump, a side-by-side **Pack Check** strip showing every saved dog's status (`Good`, `Coat Advised`, `Frosty`, `Warm`, `Pollen Watch`, `Alert`) with 1-click profile switching, and a **📋 Copy Brief** button to share a structured walk/weather brief via clipboard.
- **Official NOAA NWS Active Alerts Ticker** — Automatically queries `api.weather.gov/alerts/active` for US locations, surfacing an expandable severe-weather warning/advisory banner above the Walk Verdict whenever official advisories are active (and staying completely hidden when clear).
- **Interactive Walk Duration What-If Check (`15m / 30m / 60m`)** — Tactile 3-position rocker inside the Dog Walk & Pavement Check card that checks whether a planned walk will cross sunset, hit rising rain (`≥45%`), or cross hot-asphalt / freezing thresholds mid-walk.
- **Braun Solar Daylight & Golden-Hour Arc** — Live semicircular daylight horizon gauge inside Today's Weather Summary showing sunrise, sunset, Golden Hour cooling window, and remaining daylight.
- **Local Aviation Meteorology (FAA D-ATIS, NOAA METAR, VHF Audio & LiveATC)** — Serverless Netlify Function (`netlify/functions/atis.mjs`) + local NOAA NWS fallback providing live FAA Digital ATIS broadcasts, global ICAO METARs, a 4-cell plain-English decoder (`Wind`, `Visibility`, `Sky / Ceiling`, `Altimeter`), FAA Flight Category (`VFR`/`MVFR`/`IFR`/`LIFR`), nearby airport switcher, synthesized Web Speech **VHF Radio Readout**, and 1-click **LiveATC** links.
- **Multi-Dog Pack Roster & Personalized Thresholds** — Maintain multiple dog profiles (size, coat type, brachycephalic/flat-faced snout, pollen sensitivity, and age group) with instant switching, automatic `localStorage` persistence, undoable deletion, and JSON/standalone HTML backup export.
- **Rolling 7-Day Weather, Pollen & Walk Almanac** — Guaranteed 7-day daily outlook displaying high/low temperatures, rain probability, peak wind (`mph`/`km/h`), daily dominant allergen/pollen tier, and personalized walk status badges, paired with a **Best Walk Hours Today** recommendation strip.
- **Live-Scrubbable 24-Hour Horizon SVG Chart** — Custom cubic-Bézier temperature curve with precipitation probability bars and an O(1) hover/drag/keyboard (`←`/`→`) waveform reticle that updates air, feels-like, pavement, rain, wind, and UV telemetry in real time.
- **Offline Resilience & Race-Safe Fetching** — Network-First Service Worker (`sw.js`), `AbortController` + request-sequence guards against out-of-order responses, and a 6-hour `localStorage` last-known weather cache with timestamped offline fallback.
- **Keyboard Shortcuts** — `/` focuses city search, `R` refreshes live telemetry, `U` toggles `°F / mph` ↔ `°C / km/h`, and `←`/`→` scrubs the 24-hour chart.
- **Live Doppler Precipitation Radar** — Interactive Leaflet map on Esri World Dark Gray cartography overlaying RainViewer past and nowcast radar frames (zoom levels 3–7) with animated playback and frame timestamps.
- **4-Channel Pollen Spectrum, EPA AQI & Field Manual** — Tracks Grass, Tree, Ragweed/Weed, and Fungal Mold indices (`0–10` scale) alongside US EPA AQI, `PM2.5`, `PM10`, and ground-level Ozone (`O₃`), complete with hover popovers and an expandable, filterable 8-card **Allergen Guide**.
- **Procedural Web Audio Soundscape** — Zero external audio assets; synthesizes real-time rain, wind-speed-modulated breeze, daytime songbirds, evening crickets, radar sonar pings, and tactile hardware switch clicks via the browser Web Audio API.
- **Dual Forecast Engines & Timestamp Auto-Polling** — Switch between **Open-Meteo Global Forecast** and **NOAA National Weather Service (US)** (automatically enriched to a full 7-day almanac), backed by a drift-proof countdown timer (`5`, `10`, `15`, or `30` minutes) that recovers cleanly when background tabs regain focus.

---

## Quick Start

PawCast is a pure HTML5, CSS3, and vanilla ES6+ JavaScript web application with **no build step, bundler, or API keys required**.

### Option 1: Local Static Server (Recommended)

Serving over `http://localhost` ensures smooth geolocation permissions and external API requests:

```bash
# Clone the repository
git clone https://github.com/XayerMorgan/pawcast.git
cd pawcast

# Start any static file server (Python 3 example)
python3 -m http.server 8000
```

Then open `http://localhost:8000/weather.html` in any modern browser.

### Option 2: Portable Single-File HTML (`pawcast.html`)

Open `pawcast.html` directly in Chrome, Firefox, Safari, or Edge (`file://`) — all CSS, JS, and optimized WebP imagery are inlined into a single portable file. Rebuild it after edits and run the zero-dependency test suite with:

```bash
python build_single_html.py
node tests/core.test.js
```

---

## Documentation & Help Files

- **[User Guide & Field Manual (`HELP.md`)](HELP.md)** — Complete instructions for searching locations, configuring options, calibrating multi-dog profiles, interpreting pavement thermal scales, operating the Doppler radar, and reading pollen/AQI metrics.
- **[Project Facts & Technical Reference (`docs/PROJECT_FACTS.md`)](docs/PROJECT_FACTS.md)** — Detailed architecture breakdown, thermodynamic & aeroallergen formulas, safety thresholds, external API endpoints, `localStorage` schema, and design system tokens.

---

## Data Sources & Technology Stack

All live telemetry is fetched directly in the browser from free, keyless public APIs:

| Domain | Provider / Technology | Usage |
| :--- | :--- | :--- |
| **Global Weather** | [Open-Meteo Forecast API](https://open-meteo.com/) | Current observations, 24-hour horizon, solar/UV data, and 7-day daily forecast |
| **US Official Weather** | [NOAA National Weather Service API](https://www.weather.gov/documentation/services-web-api) | US point & hourly forecasts (`api.weather.gov`) plus direct `Weather.gov` dispatch links |
| **Air Quality & Pollen** | [Open-Meteo Air Quality API (CAMS)](https://open-meteo.com/en/docs/air-quality-api) | US EPA AQI, `PM2.5`, `PM10`, Ozone (`O₃`), and multi-species pollen hourly forecasts |
| **Geocoding** | [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) | Global city and postal-code search autocomplete |
| **Live Doppler Radar** | [RainViewer Weather Maps API](https://www.rainviewer.com/api.html) | Past & nowcast precipitation radar tiles (Zoom 3–7) |
| **Base Map Tiles** | [Leaflet 1.9.4](https://leafletjs.com/) + Esri ArcGIS | `World_Dark_Gray_Base` & `World_Dark_Gray_Reference` map layers |
| **Typography & Audio** | Google Fonts + Web Audio API | `Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`, and procedural Web Audio synthesis |

---

## Repository Layout

```text
pawcast/
├── weather.html             # Application markup, ARIA landmarks, modals & allergen reference drawer
├── styles.css               # Braun/NOAA industrial design system, themes & responsive grid
├── app.js                   # Telemetry fetchers, safety/pollen models, SVG scrubber, radar & Web Audio
├── sw.js                    # Network-First Service Worker with offline shell fallback
├── pawcast.html             # Self-contained portable single-file HTML bundle
├── build_single_html.py     # Idempotent single-file bundler & asset optimizer
├── tests/
│   └── core.test.js         # Zero-dependency Node.js unit & bundle integrity test suite
├── pawcast_logo.png         # Source emblem used to build PWA icons
├── logo-96.webp             # 96×96 header mark (precached for offline)
├── assets/charlie/          # Transparent Professor Charlie WebP sprites
├── field_station_day.webp   # Hero weather card daytime backdrop (with .jpg fallback)
├── field_station_night.webp # Hero weather card nighttime backdrop (with .jpg fallback)
├── HELP.md                  # End-user help guide, controls walkthrough & FAQ
└── docs/
    └── PROJECT_FACTS.md     # Technical specification, algorithms, APIs & state schema
```

---

## Professor Charlie sprite drop-in

The live sprites are transparent WebP files. To replace them with Freepik LoRA art (`@professorcharlie`), keep these filenames and approximate sizes:

| File | State | Size |
| :--- | :--- | :--- |
| `assets/charlie/charlie-happy.webp` | Golden walk / all clear | ~280×420, under 40 KB |
| `assets/charlie/charlie-caution.webp` | Warm pavement or mixed caution | ~280×420, under 40 KB |
| `assets/charlie/charlie-heat.webp` | Asphalt at or above 105°F, or heat alert | ~280×420, under 40 KB |
| `assets/charlie/charlie-rain.webp` | Rain likely, radar, or ATIS desk | ~280×420, under 40 KB |
| `assets/charlie/charlie-sniff.webp` | Elevated pollen or mold | ~280×420, under 40 KB |

Keep the background transparent. Do not bake labels, temperatures, or button text into the art. After replacing files, run `python build_single_html.py` so `pawcast.html` picks up the new sprites.

## Privacy & Disclaimer

- **Local-First Privacy:** Saved cities, active preferences, and dog profiles are stored strictly in your browser's `localStorage`. No accounts, analytics trackers, or third-party cookies are used.
- **Informational Use Only:** Pavement temperatures, heat comfort ratings, pollen indices, and canine care notes are mathematical estimates intended for general outdoor planning and are **not** veterinary or medical advice. Always test sun-exposed pavement directly (the 7-second bare-hand rule) and consult a licensed veterinarian or physician for health decisions.
