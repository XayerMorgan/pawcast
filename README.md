# PawCast — Weather and Dog-Walk Forecast

![PawCast Logo](logo-96.webp)

**PawCast** (`v6.1.2`) is a zero-build weather and dog-walk app. It leads with the forecast, then one walk indicator, then asphalt versus lawn, a 15/30/60-minute Walk Plan, and pack-specific gear advice. The Open-Meteo, NOAA, CAMS, RainViewer, and Netlify ATIS data engine is unchanged.

Live site: [https://pawcast-xm.netlify.app/](https://pawcast-xm.netlify.app/). That Netlify site is **not** linked to this GitHub repository, so merging a pull request does **not** publish. A manual deploy is required. See [Deployment](#deployment).

---

## What v6.1 shows

- **Weather first.** Current conditions, the next few hours, and the 7-day forecast appear before the walk indicator.
- **One walk indicator.** Example: `Good to walk Max · Pavement ~53°F (est.)`. An active official alert overrides that message. An alert that starts within 60 minutes also drops the good-to-walk wording and marks any walk that would still be going when it starts. A Tornado Warning says `Tornado Warning · Keep Max inside`. If the alerts request fails, the indicator says weather alerts are unavailable and does not call the walk safe.
- **First-run location prompt.** A new browser is asked to use location or search for a city. PawCast does not silently open on New York.
- **Walk details.** Asphalt versus lawn estimates, the 7-second hand test, and a **15 / 30 / 60 min** Walk Plan sit below the forecast.
- **Pack.** Each dog’s size, coat, snout, age, and allergy traits change gear advice.
- **Air & Pollen** and **Radar & ATIS** stay below the forecast.
- **Offline shell.** The service worker caches the app and logo. Recent city readings stay available for 6 hours with a timestamped cached-reading notice.
- **Charlie stays below the forecast.** A small drawing may sit beside the walk indicator only when it does not repeat that indicator. Pack, Air & Pollen, Radar & ATIS, and the first-run screen keep their Charlie drawings. The asphalt scene has no Charlie. `charlie-caution.webp` is retired.

Jump tabs: **Overview**, **7-Day**, **24-Hour**, **Radar & ATIS**, **Air & Pollen**, **Pack**, **Details**. Overview returns to the top of the page.

## Screenshots

Overview at 1440px:

![PawCast v6 Overview at 1440px](docs/screenshots/overview-1440.jpg)

Pack at 1440px:

![PawCast v6 Pack deck at 1440px](docs/screenshots/pack-1440.jpg)

Air & Pollen at 1440px:

![PawCast v6 Air and Pollen sniff lab at 1440px](docs/screenshots/air-pollen-1440.jpg)

Radar & ATIS at 1440px:

![PawCast v6 Radar and ATIS at 1440px](docs/screenshots/radar-atis-1440.jpg)

Overview at 390px:

![PawCast v6 Overview at 390px](docs/screenshots/overview-390.jpg)

---

## Quick start

PawCast is HTML, CSS, and vanilla JavaScript. No API keys are required.

```bash
git clone https://github.com/XayerMorgan/pawcast.git
cd pawcast
python3 -m http.server 8000
```

Open `http://localhost:8000/weather.html`. The site root `/` is rewritten to that file on Netlify.

### Build the portable file and run tests

`weather.html` is the source page, not a generated file. `pawcast.html` is the generated single-file bundle.

```bash
python3 build_single_html.py
node tests/core.test.js
```

Open `pawcast.html` directly if you need a portable copy. Rebuild it after editing `weather.html`, `styles.css`, or `app.js`.

---

## Data sources

| Domain | Source | Used for |
| :--- | :--- | :--- |
| Weather | [Open-Meteo](https://open-meteo.com/) | Current conditions, 24-hour horizon, UV, 7-day forecast |
| US forecasts and alerts | [NOAA National Weather Service](https://www.weather.gov/documentation/services-web-api) | Optional US hourly forecast and active alerts |
| Air quality and pollen | [Open-Meteo CAMS air quality](https://open-meteo.com/en/docs/air-quality-api) | US EPA AQI, PM2.5, PM10, ozone, pollen |
| Geocoding | Open-Meteo Geocoding | City and ZIP search |
| Radar | [RainViewer](https://www.rainviewer.com/api.html) | Past and nowcast precipitation tiles |
| Maps | Leaflet 1.9.4 + Esri | Dark radar basemap |
| Airport weather | `netlify/functions/atis.mjs` | FAA D-ATIS and NOAA METAR, with a browser NOAA fallback |

**CAMS** is the Copernicus Atmosphere Monitoring Service. **AQI** is the US EPA Air Quality Index. **ATIS** is Automatic Terminal Information Service. **UV** is the ultraviolet index.

---

## Deployment

`pawcast-xm` is not connected to this repo. After review, publish manually. Do not assume a merge updates [https://pawcast-xm.netlify.app/](https://pawcast-xm.netlify.app/).

`netlify.toml` builds a clean publish folder so `docs/`, tests, and markdown stay out of the live site:

```toml
[build]
  command = "python3 scripts/prepare_site.py"
  publish = "site"

[functions]
  directory = "netlify/functions"
```

| What | Path |
| :--- | :--- |
| **Publish directory** | `site/` |
| **Functions directory** | `netlify/functions` |
| **Root page** | `/` rewrites to `/weather.html` |
| **Service worker** | `/sw.js` |
| **Manifest** | `/manifest.webmanifest` |
| **ATIS function** | `netlify/functions/atis.mjs` → `/.netlify/functions/atis` |

Before a manual deploy, run:

```bash
python3 build_single_html.py
python3 scripts/prepare_site.py
```

`site/` then contains the runtime files only:

- `weather.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `pawcast.html`
- `logo-96.webp`, `favicon-32.png`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
- `field_station_day.webp`, `field_station_night.webp`, and the `.jpg` fallbacks
- `assets/charlie/*.webp`

Upload **`site/`** as the publish directory and **`netlify/functions/`** as the functions directory. `docs/`, `HELP.md`, `README.md`, and tests are not part of the published site. Dropping only `weather.html` will not register the service worker, manifest, or ATIS function.

`netlify.toml` also sets `Content-Type: application/manifest+json` for `/*.webmanifest` and `Cache-Control: no-cache` for `/sw.js`.

---

## Repository layout

```text
pawcast/
├── weather.html             # Source application page
├── styles.css               # Design system and v6 layout
├── app.js                   # Data engine, walk models, radar, and ATIS
├── sw.js                    # Network-first service worker
├── pawcast.html             # Generated single-file bundle
├── build_single_html.py     # Bundle builder
├── tests/core.test.js       # Unit and bundle tests
├── netlify.toml             # Builds site/, functions dir, root rewrite, headers
├── netlify/functions/atis.mjs
├── scripts/prepare_site.py  # Copies runtime files into site/
├── logo-96.webp
├── assets/charlie/          # happy, heat, rain, and sniff sprites
├── HELP.md
└── docs/
    ├── PROJECT_FACTS.md
    └── screenshots/         # v6 README screenshots; not published
```

---

## Charlie drawings

Four sprites remain: `charlie-happy.webp`, `charlie-heat.webp`, `charlie-rain.webp`, and `charlie-sniff.webp`. The caution sprite with brown shoes is removed and must not be restored.

Overview shows a small Charlie beside the walk indicator only when the drawing matches the state and does not repeat the indicator text. A caution that is not caused by heat shows the indicator text with no Charlie image. Heat uses `charlie-heat.webp` only when heat is the reason. Pack, Air & Pollen, Radar & ATIS, and first-run keep their drawings. The asphalt versus lawn comparison has no Charlie.

---

## Documentation

- **[HELP.md](HELP.md)** — Screen-by-screen guide using the v6 labels.
- **[docs/PROJECT_FACTS.md](docs/PROJECT_FACTS.md)** — Architecture, formulas, APIs, and storage.

---

## Privacy and disclaimer

Saved cities, preferences, and dog profiles stay in `localStorage`. Pavement, pollen, and walk notes are estimates, not veterinary advice. Always do the 7-second hand test on sunlit pavement.
