# PawCast — Recursive Self-Improvement Log

## Project Identity & Assumptions
- **Project:** PawCast (Rev 5.0) — Local Weather, Live Doppler Radar, Air Quality/Pollen & Canine Walk Field Station
- **Type:** Web App / Utility (zero-build vanilla HTML5/CSS3/ES6+ with single-file portable `pawcast.html` bundle)
- **Target Audience (Assumed):** Everyday dog owners and weather-conscious commuters checking local conditions daily on desktop and mobile before heading out, who value instant scannability, zero-account local privacy, and tactile industrial instrument design.
- **North Star:** *"This product wins when the user feels instantly certain about whether to grab the leash now or wait, wrapped in an instrument so tactile and alive they enjoy opening it every morning."*

## Best Qualities to Protect
1. **Unmistakable Industrial Identity:** Braun / Dieter Rams / NOAA field-station aesthetic (`Fraunces` serif display + `JetBrains Mono` telemetry + warm amber/orange accents + illustrated day/night hero backdrops).
2. **Instant Walk Verdict & Canine Physics:** Immediate walkability verdict strip, thermodynamic asphalt vs. grass temperature estimator, and multi-dog pack profiles with coat/snout/allergy calibration.
3. **Zero-Build, Local-First Privacy:** Keyless public APIs, `localStorage` persistence with undo toasts, and portable single-file `pawcast.html` build (`build_single_html.py`).
4. **Rich Telemetry Instruments:** Custom 24-hour cubic-Bézier SVG chart, RainViewer Doppler radar playback, 4-channel pollen/AQI monitor, and procedural Web Audio soundscape.

---

## Phase 0: Baseline (2026-12-20)

### Measurements
- **Build / Syntax:** `node --check app.js` passes (exit 0); `build_single_html.py` produces `pawcast.html` (619.7 KB).
- **Repo Footprint:** 20 root files (+ `docs/PROJECT_FACTS.md`), 2.30 MB total.
  - `weather.html`: 1,091 lines (61.2 KB)
  - `styles.css`: 3,661 lines (80.0 KB)
  - `app.js`: 4,261 lines (173.8 KB)
  - `pawcast.html`: 9,013 lines (619.7 KB)
  - `sw.js`: 52 lines (1.6 KB)
- **Runtime (Desktop 1280×900, localhost:8842):**
  - `domcontentloaded`: 321 ms
  - `load`: 1,479 ms
  - Live weather rendered: 1,735 ms
  - DOM elements: 1,116
  - Console errors: 0
  - Network: 44/44 HTTP 200 on initial load; 31/31 images visible
  - JS Heap / FPS / Audio audibility: **UNVERIFIED** (sandboxed browser runner disables `page.evaluate` for `performance.memory` and has no audio output capture)
- **Tests:** None (0 automated tests).

### Known Bugs & Friction (Evidence-Backed)
1. **[Critical/Core] Freezing weather shows heat-safety label:** `Best Walk Hours Today` displayed `NOW · 29° ☀️ Shade / Grass Advised` at 29°F (observed in `step_10_shot_1_desktop_above_fold.png`).
2. **[High/Core] High-altitude pressure mislabeled:** Denver's `surface_pressure` (`830 hPa` / `24.51 inHg` at 5,280 ft) was evaluated against sea-level thresholds and labeled `"Low Pressure · Unsettled"` instead of using `pressure_msl` (sea-level pressure).
3. **[High/UX] Mobile (390×844) above-the-fold starvation:** Stacked header (`216.5px`), Cities/Dogs bar (`220px`), and nav (`44.2px`) push `<main>` to `y = 526.8px`, cutting off the current temperature and hero below the fold (`final_step_35.png`).
4. **[High/UX] Mobile nav clipping & chip wrapping:** `"Air & Pollen"` clips mid-word to `"Air"`, `"Details"` is pushed offscreen with no scroll cue, and the Dogs `⚙` button wraps onto an orphan 4th row.
5. **[Medium/UX] Dog modal vertical overflow (1280×900):** `Delete`/`Save HTML`/`Export`/`Import` half-clipped and `Cancel`/`Save Dog` pushed below modal scroll fold; `Delete` leaves modal open while `Save Dog` closes it.
6. **[Medium/UX] Sticky section nav active-tab desync:** Active orange tab stays stuck on `Overview`, `24-Hour`, or `Air & Pollen` after scrolling or jumping.
7. **[Low/Med] Current vs. Hourly `NOW` mismatch:** Overview shows current temp/wind (e.g. `30°F / 4 mph`) while 24-Hour `NOW` card shows hourly model slot (`29°F / 1 mph`).
8. **[Low] Static summer tip in freezing weather:** `Current Weather Details` shows `"✋ Tip: Test sun-baked pavement with your bare hand for 7 seconds"` at 30°F (`step_14_shot_5`).
9. **[Low/Polish] Visual & copy paper cuts:** Bright-white native scrollbars on dark theme; `"12m"` wind abbreviation in 7-day cards (looks like meters/minutes); `"68% ·\nDew 21°F"` orphan dot; `"Waxing\nGib"` awkward wrap; disabled Radar `+` button lacks tooltip; `Hide Guide` icon low contrast.

### Baseline Scorecard
| Dimension | Baseline | Evidence |
| :--- | :---: | :--- |
| 1. Core value | **7** | Full live weather/radar/pollen/canine telemetry works with 0 errors; docked for `"Shade / Grass Advised"` at 29°F, static heat tip at 30°F, and Denver high-altitude pressure bug. |
| 2. User experience | **6** | Fast desktop overview & undo toast; docked for 62% mobile chrome pushing temp below fold, clipped mobile nav, clipped Dog modal buttons, and sticky nav active-tab desync. |
| 3. Visual craft | **7** | Cohesive Braun/NOAA industrial aesthetic & SVG chart; docked for white native scrollbars, `"12m"` wind units, `"68% ·"` orphan dot, `"Waxing\nGib"` wrap, and mobile orphan `⚙`. |
| 4. Sound and feedback | **5** | **UNVERIFIED** audio playback (capped at 5); UI toggle & Web Audio synth code verified present. |
| 5. Performance | **7** | 321 ms DCL, 1,479 ms load, 1,735 ms live data, 44/44 HTTP 200, 1,116 DOM nodes; heap/FPS UNVERIFIED. |
| 6. Code health | **6** | `node --check` passes, zero build deps; 4,261-line `app.js` with 0 automated unit tests. |
| 7. Reliability | **6** | Undo toast & SW caching work; docked for cold-weather/pressure logic bugs and zero regression test coverage. |
| 8. Accessibility | **7** | Crisp orange keyboard focus rings verified across header; docked for clipped controls at 390px/900px and low-contrast `Hide Guide` icon. |
| 9. Identity | **8** | Unmistakably PawCast — industrial meteorological hardware + canine bio-monitor. |
| 10. Wow | **7** | Illustrated day/night hero + Bézier 24h chart + instant walk verdict; room for a signature interactive moment. |
| **Average** | **6.6** | |

---

## Playbook (Recursive Process Rules)
- **Baseline rule:** Always inspect actual captured screenshots alongside automated audit text — visual inspection of `step_10_shot_1` immediately caught `"Shade / Grass Advised"` at 29°F, which text-only DOM checks missed.
- **Pass 1 lesson (Improve the Improver):** Our first Pass 1 live verification failed because `sw.js` was Cache-First (`pawcast-shell-v7`), silently serving stale `app.js`/`styles.css` even on `?cb=` cache-busted URLs! **New rule:** Whenever testing a PWA with a Service Worker, verify the active SW cache strategy (Network-First for app shell) AND check that the browser actually received the new bundle before interpreting visual results.

---

## Pass 1: Meteorological Accuracy, Trust, Unit Tests & Dark Scrollbars (2026-12-20)

### Critique Summary (5 Seats)
- **New user:** Saw `"Shade / Grass Advised"` at 29°F and `"Test sun-baked pavement"` at 30°F, undermining trust in the physics model; saw Denver pressure misreported as `24.51 inHg` (`830 hPa`).
- **Expert:** Spotted Overview vs. 24-Hour `NOW` contradiction (`30°F/4 mph` vs `29°F/1 mph`), ambiguous `"12m"` 7-day wind abbreviation, and zero unit tests.
- **Art director:** Flagged glaring bright-white Windows native scrollbars, orphan dot in `68% ·\nDew 21°F`, and truncated `"Waxing\nGib"`.
- **Reliability:** Live verification exposed Cache-First `sw.js` (`pawcast-shell-v7`) trapping browsers on stale JS/CSS across deploys.

### Changes Shipped
1. **Core Meteorological Accuracy (`app.js`):**
   - Requested and preferred `pressure_msl` over `surface_pressure` in Open-Meteo fetch/parser (fixing Denver `24.51 inHg / 830 hPa` → accurate sea-level `29.74 inHg / 1007 hPa`).
   - Added `getWalkWindowCautionLabel()` so cold hours show `"Frosty · Salt Watch"` / `"Frigid · Booties Advised"` instead of `"Shade / Grass Advised"`.
   - Added `getDynamicWeatherTip()` to update `Current Weather Details` tip dynamically for freezing, wet, warm, or comfortable conditions.
   - Synced 24-Hour `NOW` slot (`hourlyList[0]`) with live `current` observation so Overview and `NOW` match (`30° / 4 mph` in NY, `41° / 1 mph` in Denver).
   - Updated 7-day wind readout (`12 mph` instead of `12m`), 7-day cold tag (`🐾 Frosty`), two-line Humidity/Dew without orphan dot, and full lunar phase names (`Waxing Gibbous`).
2. **Automated Test Suite (`tests/core.test.js`):**
   - Created zero-dependency Node test suite exercising real `app.js` functions via lightweight `__PAWCAST_TEST_API__` hooks: **12/12 tests passing** in <0.1s.
3. **Dark Industrial Scrollbars & SW Reliability (`styles.css`, `sw.js`, `pawcast.html`):**
   - Added `color-scheme: dark`, `scrollbar-color`, and `::-webkit-scrollbar` dark styling.
   - Upgraded `sw.js` to `pawcast-shell-v8` with **Network-First + Offline Cache Fallback** so updates take effect immediately while preserving offline shell support.
   - Rebuilt portable `pawcast.html` (623.2 KB).

### Verification Evidence
- `node --check app.js` exit 0; `node tests/core.test.js` 12/12 PASS.
- Browser verification (`localhost:8842/weather.html`, 0 console errors, 0 failed network requests):
  - NY `NOW` chip: `"NOW · 30° ☀️ Frosty · Salt Watch"`; Overview & `NOW` exact match (`30° / 4 mph`); tip: `"❄️ Tip: Frosty sidewalks — rinse & dry paws after walking on salted paths"`; 7-day wind: `12 mph`..`35 mph`; dark scrollbars confirmed visually.
  - Denver pressure: `29.74 inHg / 1007 hPa` (sea-level); tip: `"🐾 Tip: Comfortable surface & air temps — great window for a full walk"`.

### Scorecard After Pass 1
| Dimension | Baseline | Pass 1 | Delta | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| 1. Core value | 7 | **8** | +1 | Cold-weather labels, dynamic tips, sea-level pressure, and `NOW` sync all verified live. |
| 2. User experience | 6 | **6** | 0 | Mobile chrome & modal clipping still pending (Pass 2 target). |
| 3. Visual craft | 7 | **8** | +1 | Dark scrollbars, clean 2-line Humidity/Dew, full lunar phase, `"mph"` units verified in screenshots. |
| 4. Sound and feedback | 5 | **5** | 0 | Audio output still UNVERIFIED. |
| 5. Performance | 7 | **7** | 0 | Unchanged; 0 console/network errors. |
| 6. Code health | 6 | **7** | +1 | Pure helpers extracted + 12 automated unit tests in `tests/core.test.js`. |
| 7. Reliability | 6 | **8** | +2 | Fixed stale-shell SW Cache-First bug (`v8` Network-First) + 12 regression tests + pressure/cold fixes. |
| 8. Accessibility | 7 | **7** | 0 | Pending mobile/modal viewport fixes in Pass 2. |
| 9. Identity | 8 | **8** | 0 | Dark scrollbars reinforce hardware cohesion. |
| 10. Wow | 7 | **7** | 0 | Signature Wow pass scheduled for Pass 3. |
| **Average** | **6.6** | **7.1** | **+0.5** | |

