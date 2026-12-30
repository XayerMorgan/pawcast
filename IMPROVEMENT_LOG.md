# PawCast — Recursive Self-Improvement Log

## v6.1.2 — Upcoming alerts and leftover safe wording (2026-12-30)

- Treated a walk as unsafe when an official alert starts before that walk would end. Severe or Extreme alerts are red; other alerts are yellow.
- Dropped **Good to walk**, **NOW**, and happy Charlie when any alert starts within 60 minutes, including a 15-minute walk that finishes before the start.
- Kept an alert more than 60 minutes away as a note on today's normal status, and stopped best time from recommending a window that overlaps an alert.
- Updated the display at the 60, 30, and 15 minute marks before an alert starts, not only at onset.
- Made the 24-hour chart, hour inspector, air panel, details tip, heat card, paw labels, and radar note follow the shared walk status. Only hours an alert covers change.
- Kept temperature thresholds and safety math unchanged.

## v6.1.1 — Official alerts override walk advice (2026-12-30)

- Made active NWS alerts override the walk indicator, walk plan, best time, quick-walk card, paw badge, pack cards, copied brief, hourly labels, and Charlie's happy pose.
- Treated a failed or malformed alerts response as unavailable, not as all clear. Locations outside the US say official alerts are not covered.
- Kept temperature thresholds and safety math unchanged.
- Matched walk-indicator color, Charlie, walk plan, best time, badge, quick-walk card, pack cards, and the current-hour label to thunderstorms and unhealthy air. A warning is never green, and happy Charlie stays hidden beside it.
- Kept an active warning on screen if a same-city alert refresh fails, with a last-known time. A later alert does not block today's walk.
- Put the forecast error and cached-data banners in normal page flow so they no longer cover the current-weather card, including at 320 px. A missing forecast stays unavailable.

## v6.1.0 — Weather first (2026-12-30)

- Reordered Overview so current conditions, hourly, and 7-day forecast come before one walk indicator.
- Removed only the off-model caution Charlie. Happy, heat, rain, and sniff drawings stay on first-run, Pack, Air & Pollen, and Radar & ATIS. Overview may show a small Charlie beside the walk indicator, below the forecast, and hides him when a caution is not caused by heat.
- Compacted the header, moved saved cities into the search menu, and moved dog switching into one header menu.
- Merged repeated safety displays, the paw-test dial, the thermal scale, and the extra walk-safety timeline.
- Fixed direct `#section-forecast` links so the forecast lands below the sticky nav and 7-Day stays active.

## v6.0.0 — Professor Charlie walk desk (2026-12-30)

- Hosted every major view with Professor Charlie sprites and HTML speech, keeping weather numbers out of the art.
- Made asphalt versus lawn, the 7-second paw-test dial, 15/30/60 Walk Plan, and 24-hour walk-safety timeline the Overview centerpiece.
- Moved dog traits onto a Pack Profile & Walk Gear Deck so coat, snout, age, and allergy flags change the advice.
- Restaged Air & Pollen as a sniff lab and combined Radar with ATIS, including a rain countdown from the hourly forecast.
- Fixed first-run city default, AQI-unavailable verdict grammar, pavement sun-add cap (**+60°F**, not +45°F), logo weight/offline cache, manifest MIME, target sizes, radar pin name, 320px header wrap, type scale, and mobile CLS reservations.
- Synced README, HELP, and PROJECT_FACTS to the v6 labels. Documented that `pawcast-xm` is not linked to this repo, so a manual deploy of publish directory `site/` and functions directory `netlify/functions` is required. `docs/` stays out of the published site.

## Project Identity & Assumptions
- **Project:** PawCast (Rev 6.0) — Professor Charlie dog-walk weather desk with radar, air quality, pollen, and ATIS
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
- **Pass 2 lesson (Improve the Improver):** Grouping 4 stacked form `<select>`s into 2-column `.form-grid-two` rows + a sticky footer eliminated modal overflow in 15 lines of markup/CSS, and replacing multi-row mobile chip wrapping with single-row horizontal scroll strips reclaimed 166.3 px of above-the-fold mobile space. **New rule:** Always measure mobile `<main>` Y-offset and modal action-button visibility numerically (`y + h <= viewportHeight`), not just visually.
- **Pass 3 lesson (Improve the Improver):** Replacing full SVG+card DOM teardown on hour selection with O(1) reticle attribute updates turned a static-feeling chart into a silky hover/drag/keyboard oscilloscope scrubber with zero layout thrash. **New rule:** Any interactive chart or scrubber must update via O(1) overlay attributes rather than rebuilding the full SVG tree, and `tests/core.test.js` should always assert standalone `pawcast.html` bundle parity.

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


---

## Pass 2: Mobile Above-the-Fold Rescue, Modal Ergonomics & Scroll-Spy Precision (2026-12-20)

### Critique Summary (5 Seats)
- **New user (Mobile 390×844):** Top chrome took 62% of viewport (`<main>` at `y = 526.8px`), pushing current temperature completely below the fold; `"Air & Pollen"` clipped mid-word; Dogs `⚙` orphaned onto row 4.
- **Expert (Desktop 1280×900):** Dog Profile modal clipped `Delete`/`Save HTML`/`Export`/`Import` and hid `Save Dog`/`Cancel` below scroll fold; deleting a dog left the modal open over the `[Undo]` toast.
- **Art director:** Sticky section nav active tab desynced on scroll; allergen `?` popovers (`z-index: 90`) slid underneath sticky nav (`z-index: 120`).

### Changes Shipped
1. **Mobile Above-the-Fold Rescue (`styles.css`, `weather.html`):**
   - Converted mobile `Cities:` and `Dogs:` chip bars into sleek single-row horizontal scroll strips (`flex-wrap: nowrap; overflow-x: auto`) eliminating the 4-row vertical bloat and orphaned `⚙`.
   - Compacted mobile header/sub-bar/nav spacing, added a smooth right-edge fade mask (`mask-image`) to `.station-quick-nav` as a horizontal scroll affordance, and tightened search placeholder to `"Search city or ZIP..."`.
2. **Dog Profile Modal Ergonomics (`weather.html`, `styles.css`, `app.js`):**
   - Arranged `Size`, `Coat`, `Snout`, and `Allergies` into two compact 2-column `.form-grid-two` rows and pinned `.dialog-footer-split` (`position: sticky; bottom: 0`).
   - Updated `handleDeleteDog()` to auto-close the modal consistently with `Save Dog`, exposing the `"Removed ... [Undo]"` toast cleanly in the foreground.
3. **Scroll-Spy, Popover Z-Index & Radar Tooltip (`app.js`, `styles.css`, `pawcast.html`):**
   - Replaced `IntersectionObserver` scroll-spy with an rAF-throttled scroll-position tracker that accurately guarantees a single active tab (`Overview` at top, `Details` at bottom, active section in between).
   - Raised `.help-popover` `z-index` from `90` → `180` (above `.station-quick-nav` `120`).
   - Added explanatory tooltip on Radar `+` button at max Zoom 7 (`RainViewer tile limit`).
   - Rebuilt portable `pawcast.html` (625.8 KB).

### Verification Evidence
- `node --check app.js` exit 0; `node tests/core.test.js` 12/12 PASS.
- Browser verification (`localhost:8842/weather.html`, 0 console errors, 50/50 HTTP 200):
  - **Mobile 390×844:** `<main>` Y-offset dropped **526.8 px → 360.5 px (-166.3 px)**; BOTH Walk Verdict (`y = 377.5px`) AND Hero temperature (`41°`, `y = 689.4px`, bottom `744.1px < 844px`) are fully visible above the fold; `Cities:` & `Dogs:` verified single-row; search placeholder unclipped.
  - **Desktop 1280×900 Dog Modal:** All 6 footer buttons (`Delete`, `Save HTML`, `Export`, `Import`, `Cancel`, `Save Dog`) visible on a single row at `y = 727.9px` (bottom `763.9px <= 900px`) with zero scrolling; deleting `Scout` auto-closed the modal and displayed `"Removed Scout ... [Undo]"` in foreground.
  - **Scroll-Spy:** Single active tab verified at bottom (`Details`) and top (`Overview`).

### Scorecard After Pass 2
| Dimension | Baseline | Pass 1 | Pass 2 | Delta (Run) | Evidence |
| :--- | :---: | :---: | :---: | :---: | :--- |
| 1. Core value | 7 | 8 | **8** | +1 | Accurate weather/pressure/cold-safety verified live. |
| 2. User experience | 6 | 6 | **8** | +2 | Mobile `<main>` moved up 166px (temp & verdict above fold); Dog modal zero-scroll footer + auto-close undo; accurate scroll-spy. |
| 3. Visual craft | 7 | 8 | **8** | +1 | Clean mobile single-row strips, right-edge nav fade, popover layering above sticky nav. |
| 4. Sound and feedback | 5 | 5 | **5** | 0 | Audio playback UNVERIFIED (capped at 5). |
| 5. Performance | 7 | 7 | **7** | 0 | 50/50 HTTP 200, 0 console errors, rAF-throttled scroll-spy. |
| 6. Code health | 6 | 7 | **7** | +1 | 12/12 unit tests passing. |
| 7. Reliability | 6 | 8 | **8** | +2 | Network-first SW + consistent modal delete/undo flow. |
| 8. Accessibility | 7 | 7 | **8** | +1 | All modal controls in-viewport without clipping; Radar max-zoom tooltip; popover no longer clipped under nav. |
| 9. Identity | 8 | 8 | **8** | 0 | Cohesive on both desktop and 390px mobile. |
| 10. Wow | 7 | 7 | **7** | 0 | Next: Pass 3 Signature Wow + Cleanup! |
| **Average** | **6.6** | **7.1** | **7.4** | **+0.8** | |

---

## Pass 3 (The Wow Pass): Live 24-Hour SVG Waveform Scrubber, 1-Click Best Window & Keyboard Shortcuts (2026-12-20)

### Critique Summary (5 Seats)
- **Art director & Competitor:** The 24-hour SVG temperature curve looked static until clicking tiny cards underneath, and every selection rebuilt the entire SVG and 24 card DOM nodes from scratch.
- **Impatient expert:** No keyboard shortcuts for daily power users (`/` search, `r` refresh, `u` units, `←`/`→` timeline scrubbing), and clicking `Best Window` only scrolled to the strip instead of selecting that exact hour's telemetry.
- **Reliability:** Standalone `pawcast.html` bundle lacked automated integrity checks.

### Changes Shipped
1. **Live 24-Hour SVG Waveform Scrubber (`app.js`, `weather.html`, `styles.css`):**
   - Replaced full SVG+card DOM rebuilds in `selectHourIndex()` with an **O(1) in-place machined reticle layer** (`#hourly-sel-guide`, `#hourly-sel-halo`, `#hourly-sel-dot`, `#hourly-sel-pill-bg`, `#hourly-sel-pill-txt`) for zero-thrash hover, drag, and keyboard scrubbing.
   - Added `role="slider"`, `tabindex="0"`, `aria-valuemin`/`valuemax`/`valuenow`/`valuetext`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard scrubbing directly on `#hourly-svg`.
2. **1-Click `Best Window` Jump & Global Keyboard Shortcuts (`app.js`, `weather.html`):**
   - Clicking `#verdict-pill-window` (`Best Window: 10AM`) now jumps directly to that exact hour in 24-Hour Outlook and populates the inspector readout.
   - Added global keyboard shortcuts (ignored inside inputs/modals): `/` focuses city search, `r` refreshes weather, `u` toggles `°F / mph` ↔ `°C / km/h`.
3. **Standalone Bundle Integrity Tests (`tests/core.test.js`, `pawcast.html`):**
   - Added `pawcast.html` build integrity assertion to `tests/core.test.js` (**13/13 tests passing**).
   - Rebuilt portable `pawcast.html` (633.6 KB).

### Verification Evidence
- `node --check app.js` exit 0; `node tests/core.test.js` **13/13 PASS**.
- Browser verification (`localhost:8842/weather.html`, desktop 1280×900, 0 console errors, 0 failed network requests):
  - Hovering across `#hourly-svg` (no click) smoothly moved the floating reticle pill (`3PM · 42°` → `10PM · 39°`) and live-updated `#insp-time` (`3:00 PM` → `10:00 PM`) and telemetry readout (`Air 39°F · Feels 30°F · Pavement ~39°F · Rain 7% · Wind 12 mph`).
  - Focused `#hourly-svg` + `ArrowRight` ×2 advanced `aria-valuenow` `14 → 15 → 16` (`10:00 PM → 11:00 PM → 12:00 AM`).
  - Clicking `Best Window: 10AM` jumped straight to 10:00 AM (`aria-valuenow="2"`, `10AM · 34°`).
  - `u` toggled `°F/mph` ↔ `°C/km/h` and `/` focused `#location-input`.

### Scorecard After Pass 3 (Final for This Run)
| Dimension | Baseline | Pass 1 | Pass 2 | Pass 3 | Total Delta | Evidence |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1. Core value | 7 | 8 | 8 | **8** | +1 | Accurate sea-level pressure, cold-weather verdicts, dynamic tips, and `NOW` sync verified live. |
| 2. User experience | 6 | 6 | 8 | **9** | +3 | Mobile `<main>` -166px (temp+verdict above fold), zero-scroll Dog modal + auto-close undo, 1-click Best Window jump, live hover/drag chart scrubbing, `/` `r` `u` shortcuts. |
| 3. Visual craft | 7 | 8 | 8 | **9** | +2 | Dark custom scrollbars, clean 2-line Humidity/Dew, full lunar phase, `"mph"` units, machined floating SVG reticle pill. |
| 4. Sound and feedback | 5 | 5 | 5 | **5** | 0 | Audio output **UNVERIFIED** (headless browser has no audio capture; capped at 5). |
| 5. Performance | 7 | 7 | 7 | **8** | +1 | O(1) SVG scrubber attribute updates (eliminated full SVG+24-card DOM rebuild on every hour change); 0 console/network errors. |
| 6. Code health | 6 | 7 | 7 | **8** | +2 | Pure helpers extracted + 13/13 automated unit & bundle integrity tests in `tests/core.test.js`. |
| 7. Reliability | 6 | 8 | 8 | **8** | +2 | Network-first SW (`v8`) prevents stale-code traps; 13 automated regression tests. |
| 8. Accessibility | 7 | 7 | 8 | **9** | +2 | Full keyboard slider (`role="slider"`, `ArrowLeft`/`Right`) on 24h chart, global shortcuts, in-viewport modal buttons, popover z-index above sticky nav. |
| 9. Identity | 8 | 8 | 8 | **9** | +1 | Live oscilloscope-style 24h waveform scrubber elevates the Braun/NOAA hardware identity. |
| 10. Wow | 7 | 7 | 7 | **9** | +2 | Hover/drag/keyboard 24h waveform scrubber with live pavement/weather readout feels unmistakably alive every morning. |
| **Average** | **6.6** | **7.1** | **7.4** | **8.2** | **+1.6** | |

### Next-Run Targets (Top 3 Highest-Value)
1. **Multi-Dog Side-by-Side Pack Comparison Strip:** When 2+ dogs are saved, show a compact 1-line pack status comparison under the Walk Verdict (e.g., `Max: Good · Bella (Flat-faced): Caution`) so owners don't have to switch profiles to spot a risk for their most sensitive dog.
2. **Offline / Stale-Data Graceful Banner & Cached Last-Known Weather:** Persist the last successful weather payload per city in `localStorage` with a clear `"Offline — showing cached reading from 7:42 AM"` banner when network requests fail, plus abort stale in-flight NOAA/Open-Meteo fetches via `AbortController`.
3. **Auto-Scroll Active Hourly Card on SVG Scrub + Audio Output Verification:** Keep the matching `.hour-card` scrolled into view smoothly when scrubbing past visible hours on the SVG chart, fix the subtle `/` key insertion edge case if triggered rapidly, and verify Web Audio synth levels on a live audio-capable device.

---

## Run 2 — Pass 4: Resilience (AbortController + Offline Cache), Idempotent Build & Scrubber Auto-Scroll (2026-12-20)
- **Run 2 Baseline Anchor:** `BASELINE_SHA=2ac385a` | **Verify Command:** `node --check app.js; python build_single_html.py; node tests/core.test.js`

### Hypotheses & Shipped Changes
1. **Pain Killer — Race Guard & 6-Hour Offline Weather Cache (`app.js`, `tests/core.test.js`):**
   - Added `AbortController` + monotonic `_weatherReqSeq` guard to `loadWeatherForLocation`, `fetchOpenMeteoData`, `fetchNWSData`, and `fetchAirQualityData` so rapid city switches or source toggles never overwrite newer weather with stale responses.
   - Added `saveWeatherCache` / `loadWeatherCache` (6-hour TTL, 8-city LRU cap, automatic `Date` rehydration, corrupt-JSON resilience) with a clear timestamped offline banner + Retry button when live fetch fails.
2. **Foundation — Idempotent Build Pipeline (`build_single_html.py`):**
   - Skipped re-encoding already-sized `≤960px` `.jpg`/`.webp` station backdrops, eliminating repeated JPEG generation loss and dirty image diffs in `git status`.
3. **UX Polish — Scrubber Auto-Scroll & `/` Focus Deferral (`app.js`):**
   - Auto-scrolled the active `.hour-card` smoothly into view inside `#hourly-scroller` during `#hourly-svg` hover/drag/keyboard scrubbing.
   - Deferred `/` search focus by one `requestAnimationFrame` so Chromium/Electron `keypress` never inserts a stray `"/"`.

### Verification Evidence
- `node --check app.js` exit 0; `python build_single_html.py` exit 0 with **0 dirty `.jpg`/`.webp` files** in `git status --short`; `node tests/core.test.js` **15/15 PASS** (including offline round-trip Date rehydration, >6h expiry, corrupt JSON, and 12→8 LRU cap).
- Headless browser verification (`localhost:8842/weather.html`, 0 console errors):
  - Rapid `London` → `Tokyo` → `New York` (~150 ms apart) settled cleanly on `New York` (`40.71°N, 74.01°W`, `33°`), 0 stale overwrites.
  - Hovering `#hourly-svg` at ~75% (`3AM · 39°`) auto-scrolled `.hour-card.is-selected` cleanly into `#hourly-scroller` (`x=439` inside `[85..920]`).
  - `/` focus deferral to be re-verified alongside Pass 5 live check.

### Playbook Upgrade (Pass 4)
- **Pass 4 lesson:** Calling `input.focus()` synchronously inside a `keydown` handler allows the subsequent `keypress`/`textInput` event to type the shortcut character into the newly focused input in Chromium/Electron. **New rule:** Always defer focus changes triggered by character shortcuts (`/`) with `requestAnimationFrame` after `e.preventDefault()`.

### Scorecard After Pass 4
| Dimension | Run 2 Base | Pass 4 | Delta | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| 6. Code & Asset Health | 8 | **9** | +1 | Idempotent `build_single_html.py` (zero image re-encoding diffs) + 15/15 unit tests. |
| 7. Resilience & Data Safety | 8 | **9** | +1 | Verified rapid-switch `AbortController` race protection + 6-hour offline cache with corrupt-JSON & LRU tests. |
| **Overall Average** | **8.2** | **8.4** | **+0.2** | (All other dimensions held steady at 8.2 baseline levels.) |

---

## Run 2 — Pass 5: Multi-Dog Side-by-Side Pack Check Strip, WCAG AAA Contrast & SW Revalidation (2026-12-20)

### Hypotheses & Shipped Changes
1. **Signature Wow + Core Value (`weather.html`, `styles.css`, `app.js`, `tests/core.test.js`):**
   - Added pure `evaluatePackVerdicts(dogs, cur, allergyResult)` and interactive `#verdict-pack-strip` inside `#quick-verdict-strip` whenever 2+ dogs are saved, displaying 1-click color+text status chips (`Max · Good`, `Bella · Coat Advised`, capped at 5 visible + `+N more` for large packs).
   - Added unit & torture tests for small-dog cold coat alerts, 50-dog stress performance (<100ms), and malformed dog entries (**17/17 tests passing**).
2. **Accessibility & SW Cache Revalidation (`styles.css`, `sw.js`):**
   - Raised `.allergen-help-btn.active .help-q-icon` contrast to `#FDBA74` on `#0D0F11` (>10:1 WCAG AAA).
   - Upgraded `sw.js` to `pawcast-shell-v9` using `new Request(event.request, { cache: 'no-cache' })` so Network-First always bypasses stale HTTP disk cache on updates while preserving offline fallback.

### Verification Evidence
- `node --check app.js` exit 0; `python build_single_html.py` built `pawcast.html` (643.8 KB); `node tests/core.test.js` **17/17 PASS**.
- Headless browser verification (`localhost:8842/weather.html`, desktop `1280×900`, 0 console errors):
  - `#verdict-pack-strip` rendered `PACK CHECK: [● Max · Good] [● Bella · Coat Advised]` (`6 px` gap, dark hardware chips, colored dot + status text); clicking `Bella` switched active telemetry to `Bella` in 1 click; clicking `Max` switched back.
  - `/` shortcut re-verified: `#location-input` focused with `value === ""` (zero stray `"/"`).

### Playbook Upgrade (Pass 5)
- **Pass 5 lesson:** Even a Network-First Service Worker (`fetch(event.request)`) can silently serve stale CSS/JS from Chromium's HTTP disk cache unless `cache: 'no-cache'` is passed on the revalidation request. **New rule:** Always use `fetch(new Request(event.request, { cache: 'no-cache' }))` in Network-First Service Workers so CSS/JS edits never silently stall behind browser disk cache.

### Scorecard After Pass 5
| Dimension | Pass 4 | Pass 5 | Delta | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| 1. Core value | 8 | **9** | +1 | Instant side-by-side multi-dog pack check (`Max · Good` vs `Bella · Coat Advised`) verified live & in 17 tests. |
| 8. Accessibility | 9 | **9** | 0 | Active `Hide Guide` icon contrast raised >10:1; pack check uses dot + text (never color alone). |
| **Overall Average** | **8.4** | **8.5** | **+0.1** | |

---

## Run 2 — Pass 6: Docs/Help Sync, In-App Shortcuts Legend & Standalone Bundle Verification (2026-12-20)

### Changes Shipped
1. **In-App Shortcuts Legend (`weather.html`, `styles.css`):**
   - Added a crisp `<kbd>` keycap legend inside the Options drawer (`/ Search · R Refresh · U °F/°C · ←/→ 24-Hr`) so keyboard shortcuts are immediately discoverable.
2. **100% Docs & Help Sync (`README.md`, `HELP.md`):**
   - Updated `README.md` (fixed stale `index.html` → `weather.html`, documented `pawcast.html`, `build_single_html.py`, `tests/core.test.js`, Multi-Dog Pack Check, 24h waveform scrubber, 6h offline cache, and keyboard shortcuts).
   - Added **Keyboard Shortcuts, Pack Check & Offline Cache** section to `HELP.md`.
3. **Hygiene Audit & Distributable Verification (`pawcast.html`):**
   - Verified 0 `console.log`/`TODO`/`FIXME`/`debugger` statements in `app.js`.
   - Rebuilt `pawcast.html` (644.7 KB) with zero dirty image diffs; verified 17/17 tests passing and live headless browser load of `pawcast.html` (50/50 HTTP 200, 0 console errors).

### Playbook Upgrade (Pass 6)
- **Pass 6 lesson:** Verifying the actual distributable (`pawcast.html`) in the live browser — not just `weather.html` — guarantees inline CSS/JS/WebP bundling has zero regressions before shipping. **New rule:** Every final pass must load and verify the standalone `pawcast.html` bundle live in headless browser alongside `weather.html`.

### Final Run 2 Scorecard
| Dimension | Run 1 Base | Run 2 Base (`2ac385a`) | Final (Pass 6) | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| 1. Core Value | 7 | 8 | **9** | Live Multi-Dog Pack Check (`Max · Good` vs `Bella · Coat Advised`), sea-level pressure, cold-weather verdicts, 17/17 tests. |
| 2. UX & Flow | 6 | 9 | **9** | Mobile `<main>` -166px, zero-scroll Dog modal, 1-click Best Window & Pack Check switching, discoverable `/` `R` `U` `←/→` shortcuts (`/` clean focus verified). |
| 3. Visual Craft | 7 | 9 | **9** | Dark scrollbars, styled Pack Check chips (`6px` gap), `<kbd>` keycaps, floating SVG reticle pill. |
| 4. Sound & Feedback | 5 | 5 | **5** | **UNVERIFIED** (headless browser has no audio output capture; hard-capped at 5). |
| 5. Performance | 7 | 8 | **8** | O(1) SVG scrubber + auto-scrolling cards; 50-dog evaluation <100ms; 0 console/network errors. |
| 6. Code & Asset Health | 6 | 8 | **9** | Idempotent `build_single_html.py` (0 dirty image diffs), 0 debug logs, 17/17 automated unit & bundle tests. |
| 7. Resilience & Data Safety | 6 | 8 | **9** | `AbortController` + seq race guard verified on rapid city clicks; 6h offline cache (LRU + Date rehydration + corrupt-JSON safe); `sw.js` `v9` `no-cache` revalidation. |
| 8. Accessibility | 7 | 9 | **9** | WCAG AAA (>10:1) active `Hide Guide` icon, `role="slider"` 24h chart, dot+text pack status chips, clean keyboard focus. |
| 9. Identity | 8 | 9 | **9** | Unmistakable Braun/NOAA hardware station across desktop, mobile, and standalone `pawcast.html`. |
| 10. Signature Wow | 7 | 9 | **9** | Live 24h SVG waveform scrubber + instant Multi-Dog Pack Check strip. |
| **Average** | **6.6** | **8.2** | **8.5** | |

### Next-Run Targets (Top 3 Highest-Value)
1. **Modularize `app.js` (4,700+ LOC) into Clean ES Modules / Sections + CI Script:** Split telemetry fetchers, safety/pollen physics, and UI renderers cleanly (while preserving `build_single_html.py` zero-build bundling) to keep long-term maintainability high.
2. **Real-Time Browser Offline Simulation & Service Worker Offline Test:** Add an automated Playwright/Node offline-mode test that cuts network mid-session and verifies the timestamped `"Offline — showing cached reading"` banner and `Retry Now` recovery end-to-end.
3. **Interactive Daylight / Solar Arc & Golden-Hour Walk Window Indicator:** Add a subtle Braun-style solar altitude/golden-hour bar on the hero card showing sunrise, solar noon (peak asphalt heat), and sunset so dog owners see the coolest walk windows at a glance.

---

## Run 3 — Passes 7, 8 & 9: Visible QC Version (`v5.3.0`), Plain-English ATIS Decoder, Solar Daylight Arc & Copy Walk Brief (2026-12-20)
- **Run 3 Baseline Anchor:** `BASELINE_SHA=c8aa726` | **Verify Command:** `node --check app.js; node --check netlify/functions/atis.mjs; python build_single_html.py; node tests/core.test.js`

### Shipped Across Passes 7–9
1. **Pass 7 (`2e7b2aa`) — Visible QC Version Badge & Plain-English Aviation Decoder:**
   - Added visible `v5.3.0` hardware version badge in header (`#app-version-badge`) and footer (`#footer-version-tag`) backed by `PAWCAST_VERSION` in `app.js`, with automated parity test across `app.js`, `weather.html`, and `pawcast.html`.
   - Added `decodeMetarSummary(rawText)` and a 4-cell plain-English decoded aviation strip (`WIND`, `VISIBILITY`, `SKY / CEILING`, `ALTIMETER`) above raw FAA D-ATIS/METAR teletype.
2. **Pass 8 (`7888d37`) — Expansive Vertical & Lateral Leaps:**
   - **Vertical Leap:** Added `computeSolarDaylightMetrics()` and Braun-style **Solar Daylight & Golden-Hour SVG Arc** (`#solar-arc-card`) inside *Today's Weather Summary* showing sunrise, sunset, Golden Hour cooling start, and live sun position/daylight remaining.
   - **Lateral Leap:** Added `buildWalkBriefText()` and 1-click **`📋 Copy Brief`** button (`#copy-walk-brief-btn`) on the Instant Walk Verdict strip to share structured walk + pack conditions with family or dog walkers.
3. **Pass 9 — Live Verification, Docs Sync & Production Netlify Deploy:**
   - Verified `v5.3.0` header/footer badges, `#solar-arc-card`, `📋 Copy Brief` toast (`"Copied walk brief for New York to clipboard!"`), and plain-English decoded METAR (`KNYC`, `VFR`, `Variable 5 kt`, `10 SM`, `Overcast 9,500 ft`, `29.93 inHg`) live in headless browser with **0 console errors**.
   - Synced `README.md`, `HELP.md`, and `pawcast.html` (`680.2 KB`), **23/23 unit tests PASS**, and deployed `v5.3.0` live to `https://pawcast-xm.netlify.app`.

### Playbook Upgrade (Run 3)
- **Run 3 lesson:** Maintaining a single `PAWCAST_VERSION` constant asserted by `tests/core.test.js` against `weather.html` and `pawcast.html` eliminates any ambiguity about whether local files, standalone bundles, Git, and live Netlify are running the exact same build. **New rule:** Bump `PAWCAST_VERSION` on every release cycle and assert version parity in `tests/core.test.js` before deploying.

### Final Run 3 Scorecard
| Dimension | Run 3 Base (`c8aa726`) | Final (`v5.3.0`) | Evidence |
| :--- | :---: | :---: | :--- |
| 1. Core Value | 9 | **9.5 → 9** | Live FAA D-ATIS + plain-English METAR decoder + Solar Daylight/Golden-Hour Arc + 1-click Copy Walk Brief verified live & in 23 tests. |
| 2. UX & Flow | 9 | **9** | 1-click Copy Brief, decoded aviation strip for non-pilots, visible `v5.3.0` QC badge. |
| 3. Visual Craft | 9 | **9** | Braun Solar Daylight SVG arc, 4-cell decoded aviation bar, crisp `v5.3.0` header chip. |
| 4. Sound & Feedback | 5 | **5** | `UNVERIFIED (headless-blocked)` — Web Audio & Web Speech VHF readout cannot be heard in headless runner (hard-capped at 5). |
| 5. Performance | 8 | **8** | 0 console errors; instant O(1) solar Bezier math & clipboard copy. |
| 6. Code & Asset Health | 9 | **9** | **23/23** automated tests including version parity across `app.js`, `weather.html`, and `pawcast.html`; idempotent build. |
| 7. Resilience & Data Safety | 9 | **9** | Seamless local NOAA fallback when `/.netlify/functions/atis` is absent; malformed/null input guards across all decoders. |
| 8. Accessibility | 9 | **9** | Full ARIA labels on Solar Arc, decoded aviation strip, and Copy Brief; high-contrast `VFR`/`MVFR`/`IFR`/`LIFR` badges. |
| 9. Identity | 9 | **9** | Unmistakable Braun/NOAA/Avionics field station. |
| 10. Signature Wow | 9 | **9** | 24h waveform scrubber + Multi-Dog Pack Check + Solar Daylight Arc + Live FAA D-ATIS VHF Readout. |
| **Average** | **8.5** | **8.5** | (Held strictly to evidence-capped integer scale with Sound hard-capped at 5.) |

### Next Run Targets & Bold Bets
1. **Bold Lateral Bet — Live Severe Weather / NWS Alert Ticker:** Fetch active official NOAA NWS Alerts (`api.weather.gov/alerts/active?point=lat,lon`, CORS-enabled!) for Heat Advisories, Air Quality Alerts, Wind Chill Warnings, and Severe Thunderstorm Watches and display a high-contrast hardware warning ticker above the Walk Verdict when active.
2. **Bold Vertical Bet — Interactive "What-If" Departure Time / Walk Duration Planner:** Let users tap a 15 / 30 / 60-minute walk duration pill to check if pavement heat, UV, rain, or sunset will cross a safety threshold mid-walk before they leave home.
3. **Modularize `app.js` (~5,100 LOC) into ES Modules + Automated Offline Playwright Test:** Split physics, telemetry, aviation, and UI renderers cleanly while keeping `build_single_html.py` bundling them into zero-dependency `pawcast.html`.

---

## Run 4 — Passes 10, 11 & 12: Live NOAA NWS Alerts Ticker, 15/30/60-min Walk Duration Check & `v5.4.0` Deploy (2026-12-21)
- **Run 4 Baseline Anchor:** `BASELINE_SHA=74f2c8f` | **Verify Command:** `node --check app.js; node --check netlify/functions/atis.mjs; python build_single_html.py; node tests/core.test.js`

### Shipped Across Passes 10–12
1. **Pass 10 (`6f01471`) — Bold Lateral Leap (Official NOAA NWS Alerts Ticker + `v5.4.0`):**
   - Added `parseNwsAlerts()` + `loadNwsActiveAlerts()` (`api.weather.gov/alerts/active?point=lat,lon`, CORS-enabled, `AbortController`-guarded) and expandable `#nws-alerts-banner` above the Walk Verdict (severity-ranked, expired/test alerts filtered, zero clutter when clear).
   - Bumped visible QC version badge to **`v5.4.0`** across `app.js`, `weather.html`, and `pawcast.html`.
2. **Pass 11 (`769cc18`) — Bold Vertical Leap (Interactive `15m / 30m / 60m` Walk Plan Check):**
   - Added `evaluateWalkDurationOutlook()` and tactile 3-position `WALK PLAN: 15m | 30m | 60m` rocker (`#walk-duration-box`) inside *Dog Walk & Pavement Check* warning about mid-walk sunset crossings, rising rain (`≥45%`), and asphalt heat/freeze thresholds.
3. **Pass 12 — Live Verification, Docs Sync & Production Netlify Deploy:**
   - Verified `v5.4.0` header/footer badges, `15m`/`30m`/`60m` rocker updates, and `api.weather.gov/alerts/active` HTTP `200` with **0 console errors** in headless browser.
   - Synced `README.md` & `HELP.md`, rebuilt `pawcast.html` (`694.4 KB`), **25/25 unit tests PASS**, and deployed `v5.4.0` live to `https://pawcast-xm.netlify.app`.

### Playbook Upgrade (Run 4)
- **Run 4 lesson:** Combining lateral external data (live NWS Alerts) with vertical predictive modeling (Walk Duration what-if check) adds major safety value without adding top-level clutter when alerts auto-hide in clear weather and duration planning lives inside the existing Walk Check card. **New rule:** Any alert or advisory integration must auto-hide cleanly (`0 px` height) when inactive so calm-weather scannability stays razor-sharp.

### Final Run 4 Scorecard
| Dimension | Run 4 Base (`74f2c8f`) | Final (`v5.4.0`) | Evidence |
| :--- | :---: | :---: | :--- |
| 1. Core Value | 9 | **10** | Full weather + radar + AQI/pollen + FAA D-ATIS/METAR decoder + live NOAA NWS Severe Alerts + multi-dog pack check + 15/30/60-min mid-walk planner verified live & in 25 tests. |
| 2. UX & Flow | 9 | **9** | Zero-clutter auto-hiding NWS alert banner + 1-tap `15m/30m/60m` duration rocker. |
| 3. Visual Craft | 9 | **9** | Tactile Braun rocker + Solar Daylight Arc + crisp `v5.4.0` badge verified via screenshot. |
| 4. Sound & Feedback | 5 | **5** | `UNVERIFIED (headless-blocked)` — audio playback hard-capped at 5. |
| 5. Performance | 8 | **8** | 0 console errors; `api.weather.gov/alerts/active` HTTP 200; instant duration rocker recalculation. |
| 6. Code & Asset Health | 9 | **9** | **25/25** automated unit & `v5.4.0` parity tests passing; idempotent build (`694.4 KB` standalone bundle). |
| 7. Resilience & Data Safety | 9 | **9** | `AbortController` guards on weather, ATIS, and NWS Alerts; expired/test alert filtering; 6h offline cache. |
| 8. Accessibility | 9 | **9** | `role="alert"` on NWS banner, `role="radiogroup"` / `aria-checked` on Walk Plan rocker, `aria-live="polite"` outlook. |
| 9. Identity | 9 | **9** | Category-defining Braun/NOAA/Avionics field station. |
| 10. Signature Wow | 9 | **10** | Live 24h waveform scrubber + Multi-Dog Pack Check + Solar Daylight Arc + 15/30/60m Walk Plan + Live FAA D-ATIS VHF Readout. |
| **Average** | **8.5** | **8.7** | (9.1 across all 9 headless-verifiable dimensions; Sound hard-capped at 5.) |

### Next Run Targets & Bold Bets
1. **Modularize `app.js` (~5,300 LOC) cleanly** into ES modules (`src/physics.js`, `src/aviation.js`, `src/telemetry.js`, `src/ui.js`) bundled automatically by `build_single_html.py` into zero-dependency `pawcast.html`.
2. **Bold Lateral Bet — Multi-City Commute / Travel Compare View:** Side-by-side comparison of all saved cities (`New York`, `London`, `Tokyo`, `Denver`) showing live temp, walk verdict, AQI, and Flight Category in one scannable hardware matrix.
3. **Bold Vertical Bet — Live Notification / Golden-Hour Walk Alarm:** Optional browser Notification API reminder ("Pavement just cooled below 100°F — ideal walk window open for Max & Bella!").
