# PawCast User Guide

Welcome to **PawCast** (`v6.1.2`). The forecast comes first, then one walk indicator. A small Charlie drawing may sit beside that indicator. This guide matches the current screens, labels, and tabs.

On a first visit, PawCast asks **Check the weather for your location**. Choose **Use my location** or **Search for a city**. It does not silently open on New York.

---

## Words and acronyms used in the app

- **AQI** — Air Quality Index. The US EPA 0–500 scale for outdoor air pollution. 0–50 is Good, 51–100 Moderate, 101–150 Unhealthy for Sensitive Groups, 151+ Unhealthy.
- **EPA** — United States Environmental Protection Agency, the agency behind the AQI scale.
- **NOAA** — National Oceanic and Atmospheric Administration. PawCast uses NOAA’s National Weather Service for US forecasts, alerts, and some airport observations.
- **NWS** — National Weather Service, the NOAA office that publishes US forecasts and alerts.
- **CAMS** — Copernicus Atmosphere Monitoring Service. Open-Meteo uses CAMS for air-quality and, in Europe, live pollen counts.
- **UV** — Ultraviolet index, a measure of sun strength. Higher UV helps heat dark pavement.
- **ATIS** — Automatic Terminal Information Service, a repeating airport weather and runway broadcast.
- **D-ATIS** — Digital ATIS, the text form of that airport broadcast.
- **METAR** — Meteorological Aerodrome Report, a coded airport weather observation.
- **VFR / MVFR / IFR / LIFR** — Flight categories from clear visual flying to very poor visibility.
- **PM2.5 / PM10** — Fine and coarse airborne particles, measured in micrograms per cubic meter.
- **O₃** — Ground-level ozone, a lung irritant that often peaks on warm sunny afternoons.

---

## 1. First run, search, and saved cities

- **First-run prompt:** If no city is saved yet, the location dialog appears before any forecast loads.
- **Search:** Type at least 2 characters in **Search city or ZIP...** and pick a result. `/` focuses the search box.
- **GPS:** Use the compass button in the search bar, or **Use my location** on first run. Location needs `https://` or `http://localhost`.
- **Cities bar:** Saved cities appear as chips. Click a chip to switch. Use the pencil to edit and `×` to remove.
- **+ Save:** Pins the current city. The gear beside Cities opens **Manage Saved Locations**.

---

## 2. Units, Options, and shortcuts

Use the **°F / mph** or **°C / km/h** switch in the header.

Click **Options** to open:
- **Weather Data Source:** Open-Meteo Global Forecast, or NOAA National Weather Service (US).
- **Auto-Refresh:** Every 5, 10, 15, or 30 minutes, or Off. The circular refresh button updates weather now.
- **Weather Audio:** Off by default. Turn it on for clicks and ambient weather sound.
- **Save Local HTML:** Downloads a standalone copy with your dogs and cities baked in.
- **Official Weather.gov:** Opens the official forecast for the current coordinates.

Keyboard shortcuts outside text fields:
- `/` search
- `R` refresh
- `U` toggle units
- `←` / `→` scrub the 24-hour chart when it is focused
- On the hourly card strip, `←` / `→` move between hours
- `Esc` closes the dog dialog, location dialog, Allergen Guide, or Options drawer

---

## 3. Tabs

The jump bar has seven tabs:

1. **Overview** — Returns to the top: current weather, next hours, 7-day forecast, walk indicator, then asphalt versus lawn and the walk plan. A small Charlie may sit beside the indicator.
2. **7-Day** — Jumps to the 7-day forecast. Select a day for details.
3. **24-Hour** — Temperature curve, rain bars, hour inspector, and hourly cards with Safe, Caution, or Alert.
4. **Radar & ATIS** — Rain radar, storm countdown, Charlie, and the airport ATIS/METAR panel.
5. **Air & Pollen** — AQI gauges, pollen jars, Charlie, and paw-care cards.
6. **Pack** — Dog cards, gear advice, and Charlie.
7. **Details** — Rain chance, wind, UV, humidity, dew point, and pressure.

---

## 4. Overview: forecast and walk indicator

The walk indicator uses live values, for example **Good to walk Max · Pavement ~53°F (est.)**. A non-safe state names the cause and what to do, such as **Too hot to walk Max · Pavement ~156°F (est.). Use grass or shade.** Heat, cold, storm, rain, and air quality use their own wording and color, and they do not blame pavement when pavement is not the cause. A thunderstorm or unhealthy air is never shown as a green walk. If an official alert starts within the next 60 minutes, the indicator drops **Good to walk** and names the start time, for example **Tornado Warning starts 9:58 AM · Be inside before then**. A 15, 30, or 60 minute plan is unsafe when the alert starts before that walk would end. A shorter walk that finishes first still does not say Safe. If weather did not load, it says **No data · Walk conditions unavailable**. If air quality did not load, the indicator says air quality is unavailable. It does not invent an AQI.

A small Charlie may appear beside the indicator. He is hidden when the walk is only a caution and heat is not the reason, so a happy drawing never sits beside a warning. Heat uses the heat drawing only when heat is the cause. The asphalt and lawn comparison has no Charlie.

### 7-second hand test
Press the back of your bare hand on sunlit pavement for **7 seconds**. If you cannot hold it comfortably, the pavement is too hot for paws. The surface details show the estimated asphalt temperature in words such as **Paw safe**, **Caution**, or **Burn risk**.

### Pavement estimate
PawCast estimates asphalt and lawn temperatures from air temperature, UV, day or night, and wind. Direct sun can heat dark asphalt about **40–60°F** above air temperature. The model can add up to **+60°F** at peak sun, then subtract a little for wind. Lawn is estimated a few degrees cooler than air.

Open **How we estimate pavement and veterinary sources** for the AAHA, WSU, Royal Kennel Club, and AVMA notes.

Typical asphalt bands:
- Below **32°F**: chilly or freeze watch; look for ice and road salt.
- **32°F to 104°F**: paws generally safe, still do the hand test.
- **105°F to 124°F**: warm pavement; prefer grass and shade.
- **125°F and up**: burn risk; stay off sunlit asphalt.

These are estimates, not measurements.

### Walk Plan
Choose **15 min**, **30 min**, or **60 min**. PawCast checks whether that walk would cross sunset, rising rain, hot asphalt, or freezing ground. The line under the buttons reports Safe, Caution, or Alert for each length.

### 24-hour walk-safety timeline
Each hour is labeled with a time and a word: **Safe**, **Caution**, or **Alert**. Color is never the only signal.

### Pack Check and Copy Brief
If two or more dogs are saved, **Pack Check** compares their walk status. **Copy Brief** copies a short weather and walk summary.

---

## 5. Pack: dog profiles and walk gear

**Pack** is the main place to see how each dog changes the advice. Each card shows size, coat, snout, age, and allergy status, plus the current walk result.

Click a card to make that dog active. Click **Edit dog profiles**, the header **Dog: [Name]** button, **+ Dog**, or a dog chip’s pencil to open **Manage Dogs & Walk Preferences**.

Traits that change guidance:
- **Size:** Small dogs get cold sooner.
- **Coat:** Double or dark coats hold or absorb more heat. Hairless or short coats need more cold protection.
- **Snout:** Flat-faced / brachycephalic dogs overheat sooner and are treated as more sensitive to poor air.
- **Allergies:** Allergy-sensitive dogs get earlier paw-wipe and coat reminders.
- **Age:** Puppies and seniors get more conservative heat and cold advice.

The gear cards then suggest things such as a shaded trail, booties, a coat, a shorter loop, or a paw-wipe kit.

In the dialog, **Export** downloads `pawcast_pack_config_YYYY-MM-DD.json`. **Import** restores a backup. **Save Dog** stores the profile in this browser.

---

## 6. Air & Pollen sniff lab

The sniff lab shows:
- **US EPA AQI**, **PM2.5**, **Ozone (O₃)**, and **PM10**
- Four jars: Grass / Turf Pollen, Tree Pollen, Ragweed and Weeds, and Mold and Damp Spores
- Care cards: **Wipe paws after walk**, **Dry between toes**, and **Allergy risk for this dog**

Pollen and mold use a 0–10 scale: Low, Moderate, or High. Outside Europe, pollen and mold are often **estimates** from season and weather, and the app labels them **Est.** If AQI is missing, the gauge says unavailable.

Use **?** for a short definition, or **Allergen Guide** for the 8-card reference. Filter with **All Definitions (8)**, **Pollens & Mold (4)**, or **Air Quality & Particulates (4)**.

---

## 7. Radar & ATIS

**Radar & ATIS** combines the rain map with the airport weather desk.

Radar:
- **Play Radar** animates RainViewer frames.
- Drag to pan. Zoom runs from 3 to 7.
- The city pin is labeled with the selected city.
- Rain intensity is labeled Light, Mod, Heavy, and Severe.

Storm desk:
- **Rain arrives** uses the hourly forecast. **None in 24h** means no hour reaches a 50% rain chance.
- **Quick walk** says whether a short outing still fits.

Airport panel, **Local Airport ATIS & Flight Weather**:
- ATIS is the repeating airport weather broadcast. METAR is the coded observation.
- The decoded row shows Wind, Visibility, Sky / Ceiling, and Altimeter in plain language.
- **Play VHF Readout** speaks the report in the browser.
- **LiveATC Audio** opens LiveATC.net. PawCast cannot embed that stream.

On a full Netlify deploy, ATIS comes from `/.netlify/functions/atis`. If that function is missing, PawCast falls back to a NOAA observation when one is available.

---

## 8. Details, alerts, and offline use

**Details** shows rain chance, wind and gusts, UV index, humidity, dew point, and pressure.

If NOAA posts an active US alert, a banner appears above current conditions. The walk indicator, walk plan, best time, pack cards, hourly labels, copied brief, and Charlie drawing all follow that alert. A warning never says it is good to walk. An alert more than 60 minutes away keeps today's normal walk status and adds a note with the start time. Best time never recommends a window that overlaps an alert. The 24-hour chart, hour inspector, air panel, and details tip follow the same walk status, and only the hours an alert covers change. If the alerts request fails, PawCast says **Weather alerts unavailable** and does not imply all clear. Outside the US, it says official alerts are not covered for that location.

Offline:
- The service worker caches the app shell, including the logo and the remaining Charlie drawings.
- Recent city readings stay in the browser for 6 hours.
- If the network fails, PawCast shows the cached reading with a timestamp and **Retry Now**.

---

## 9. Troubleshooting

- **No forecast on first visit:** Finish the location prompt or search for a city.
- **GPS fails:** Allow location and use HTTPS or localhost.
- **No sound:** Open **Options** and turn **Weather Audio** on.
- **Version check:** Options and the footer both show `v6.1.2`.
