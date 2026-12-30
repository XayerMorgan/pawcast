# PawCast — Professor Charlie’s Dog-Walk Weather Desk

![PawCast Logo](logo-96.webp)

**PawCast** (`v6.0.0`) is a zero-build weather and dog-walk app hosted by Professor Charlie. It keeps the existing Open-Meteo, NOAA, CAMS, RainViewer, and Netlify ATIS data engine, and puts the walk decision on the main stage: asphalt versus lawn, the 7-second paw test, a 15/30/60-minute Walk Plan, and pack-specific gear advice.

Live site: [https://pawcast-xm.netlify.app/](https://pawcast-xm.netlify.app/). That Netlify site is **not** linked to this GitHub repository, so merging a pull request does **not** publish. A manual deploy is required. See [Deployment](#deployment).

---

## What v6 actually shows

- **Professor Charlie** hosts Overview, Pack, Air & Pollen, and Radar & ATIS. His speech and every number stay in HTML.
- **First-run location prompt.** A new browser is asked to use location or search for a city. PawCast does not silently open on New York.
- **Overview centerpiece.** Asphalt vs lawn estimates, a 7-second paw-test dial, **15 min / 30 min / 60 min** Walk Plan, and a 24-hour walk-safety timeline labeled Safe, Caution, or Alert.
- **Pack Profile & Walk Gear Deck.** The **Pack** tab shows each dog’s size, coat, snout, age, and allergy traits, and those traits change gear advice.
- **Air & Pollen sniff lab.** AQI gauges, four pollen/mold jars, and paw-care cards.
- **Radar & ATIS.** RainViewer radar, a rain countdown, and the airport ATIS/METAR panel on the same tab.
- **Offline shell.** The service worker caches the app, logo, and Charlie sprites. Recent city readings stay available for 6 hours with a timestamped cached-reading notice.

Jump tabs: **Overview**, **7-Day**, **24-Hour**, **Pack**, **Air & Pollen**, **Radar & ATIS**, **Details**.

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

Open `pawcast.html` directly if you need a portable copy. Rebuild it after editing `weather.html`, `styles.css`, `app.js`, or the Charlie sprites.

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
├── app.js                   # Data engine, walk models, radar, ATIS, Charlie desk
├── sw.js                    # Network-first service worker
├── pawcast.html             # Generated single-file bundle
├── build_single_html.py     # Bundle builder
├── tests/core.test.js       # Unit and bundle tests
├── netlify.toml             # Builds site/, functions dir, root rewrite, headers
├── netlify/functions/atis.mjs
├── scripts/prepare_site.py  # Copies runtime files into site/
├── logo-96.webp
├── assets/charlie/          # Transparent Charlie sprites
├── HELP.md
└── docs/
    ├── PROJECT_FACTS.md
    └── screenshots/         # v6 README screenshots; not published
```

---

## Professor Charlie sprite drop-in

Replace these transparent WebP files with Freepik LoRA art (`@professorcharlie`). Keep the filenames. Do not bake labels or numbers into the art.

| File | State | Current size |
| :--- | :--- | :--- |
| `assets/charlie/charlie-happy.webp` | All clear / golden walk | 224×420, 19 KB |
| `assets/charlie/charlie-caution.webp` | Warm pavement or mixed caution | 280×404, 20 KB |
| `assets/charlie/charlie-heat.webp` | Asphalt at or above 105°F, or heat alert | 260×420, 24 KB |
| `assets/charlie/charlie-rain.webp` | Rain, radar, or ATIS desk | 267×420, 22 KB |
| `assets/charlie/charlie-sniff.webp` | Elevated pollen or mold | 264×420, 25 KB |

Aim for about 280×420 and under 40 KB each. After replacing files, run `python3 build_single_html.py`.

---

## Documentation

- **[HELP.md](HELP.md)** — Screen-by-screen guide using the v6 labels.
- **[docs/PROJECT_FACTS.md](docs/PROJECT_FACTS.md)** — Architecture, formulas, APIs, and storage.

---

## Privacy and disclaimer

Saved cities, preferences, and dog profiles stay in `localStorage`. Pavement, pollen, and walk notes are estimates, not veterinary advice. Always do the 7-second hand test on sunlit pavement.
