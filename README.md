<h1 align="center">Aura domu</h1>

<h3 align="center">Your smart home. Beautifully connected.</h3>

<p align="center">A ready-to-use, full-screen dashboard for Home Assistant.<br>Automatically discover your rooms and devices, then make it yours — without writing YAML for everyday customisation.</p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="https://img.shields.io/badge/Explore_the_live_demo-176B87?style=for-the-badge" alt="Explore the live demo"></a>
  <a href="#installation"><img src="https://img.shields.io/badge/Get_started-41BDF5?style=for-the-badge" alt="Get started"></a>
</p>

<p align="center">
  <a href="https://github.com/krystianokris/aura-domu/releases"><img alt="Release" src="https://img.shields.io/github/v/release/krystianokris/aura-domu?style=flat-square"></a>
  <a href="https://www.home-assistant.io/integrations/marketplace/"><img alt="Marketplace (formerly HACS)" src="https://img.shields.io/badge/Marketplace%20(formerly%20HACS)-Default-41BDF5?style=flat-square"></a>
  <img alt="License" src="https://img.shields.io/github/license/krystianokris/aura-domu?style=flat-square">
  <a href="https://buymeacoffee.com/krystianokris"><img alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-support-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=black"></a>
</p>

<p align="center"><b>English</b> · <a href="README.pl.md">Polski</a> · <a href="https://krystianokris.github.io/aura-domu/demo/">Live demo</a></p>

<p align="center">
  <a href="https://krystianokris.github.io/aura-domu/demo/"><img src="docs/screenshots/home.webp" alt="Aura domu home dashboard with room controls, weather and energy overview" width="100%"></a>
</p>

<p align="center"><em>Explore the interactive demo — no installation or Home Assistant connection required.</em></p>

| Dark mode | Mobile |
|:---:|:---:|
| <img src="docs/screenshots/home-dark.webp" alt="Dark theme dashboard" width="100%"> | <img src="docs/screenshots/mobile.webp" alt="Dashboard on a phone" width="230"> |

## Why Aura domu?

| | |
|:---|:---|
| **Ready for your home** | Automatically discovers rooms, devices and supported controls from Home Assistant. Tabs without relevant data stay hidden. |
| **Your dashboard, your way** | Create up to five custom tabs with your own names, icons, pictures and entity tiles. Rearrange sections and customise devices through the interface. |
| **Built for every screen** | Responsive layouts, built-in full-screen mode and five screensaver styles for wall tablets. |
| **A distinctive visual experience** | Animated illustrations, live weather scenes, a home mood orb and automatic light and dark themes. |
| **Personalisation that follows you** | Device customisations and custom tabs follow your Home Assistant account; screen-specific preferences stay on each device. |
| **Open to everyone** | Free and open source, with 17 interface languages. |

## Get started

Find **Aura domu** in Marketplace (formerly HACS), install it and follow the [dashboard setup instructions](#add-the-dashboard). Once added, Aura discovers your home automatically. Advanced YAML configuration is optional.

If Aura is useful to you, consider [giving the project a star](https://github.com/krystianokris/aura-domu) to help others discover it.

A soft neumorphic look, light and dark theme, drawn scenes instead of photos, and tiles that rise out of concave dimples when you open a tab. Works on a desktop, a wall tablet and a phone.

> **Beta: new features arrive often.** The interface is in **English, Polish, German, Romanian, Dutch, French, Czech, Swedish, Italian, Greek, Danish, Thai, Slovak, Russian, Portuguese, Spanish, Hungarian and Ukrainian**. It follows the language of your Home Assistant profile and uses English if that language is not available. You can also set `language: en`, `pl`, `de`, `ro`, `nl`, `fr`, `cs`, `sv`, `it`, `el`, `da`, `th`, `sk`, `ru`, `pt`, `es`, `hu` or `uk`, or choose a language on each device in **Settings**. Want to add yours? See the [translation guide](i18n/README.md). Room and device names come from your own Home Assistant areas and entities. Feedback and ideas are very welcome: [report a bug or suggest a change](../../issues/new/choose).

## Contents
[Features](#features) · [Installation](#installation) · [Zero-config start](#zero-config-start) · [Configuration](#configuration) · [Options](#all-options) · [Full screen](#full-screen-dashboard) · [FAQ](#faq)

## Features

### Home
Clock, greeting and a **home mood orb**: its colour follows room temperatures, its pulse follows power draw, red means an alarm. Below: scenes, *Now* tiles — lights with "turn all off", thermostat, energy with a chart, security — and rooms. Events such as the doorbell, a leak, CO or finished laundry appear on the orb, and reminders show up when the bins go out tomorrow or an F1 weekend is on. A **Notices** bar above *Now* shows only what needs attention: Home Assistant notifications (× dismisses them in HA), windows and doors left open for more than 5 minutes, a finished appliance, and your own sensors or helpers (for example "mail in the box"). It disappears when there is nothing to show; each source can be switched off in **Settings → Notices on Home**.


### Rooms
Room tiles with temperature and light count (the bulb switches the whole room). Inside a room: **Lights** (with brightness slider), **Climate**, **Media**, **Sensors** and **Devices** — washer, dryer, 3D printer, litter box, pet feeder, air purifier… plus a room switcher at the bottom. Rooms are grouped by **floor** (Ground floor, First floor…) with the lights on and the temperature range, and the Rooms tab shows all **blinds** with Open all / Close all. A room also has **Blinds and gates** with ▲ ■ ▼.

| Rooms | Room | Room on a phone |
|---|---|---|
| ![](docs/screenshots/rooms.webp) | ![](docs/screenshots/room.webp) | ![](docs/screenshots/mobile-room.webp) |

### Climate & Heating
Temperature and humidity of every room and all thermostats. **Air conditioners** get their own panel built from what the unit reports in HA: modes (Heat, Cool, Dry, Fan, Auto…), fan speed, vertical and horizontal swing, presets (Eco, Boost, Sleep…) and power. **Heating** shows the boiler (flame and flowing pipes while it heats), radiator circuits with valves and floor heating, **Auto / Comfort / Eco / Boost** modes (applied on a second tap), gas used today and boiler run time from history. In a **flat without its own boiler** (radiator valves only) the tab shows just the rooms: an overview with the average temperature, rooms calling for heat and the coldest room, valve opening per room and the same modes for every room.

| Climate | Heating |
|---|---|
| ![](docs/screenshots/climate.webp) | ![](docs/screenshots/heating.webp) |

| Heating in a flat (thermostats only, no boiler) |
|---|
| ![](docs/screenshots/heating-flat.webp) |

An optional **heat pump** tile shows the outdoor unit, operating status and available readings such as power, modulation, flow and return temperatures, hot water, electricity and heat today, COP, defrost and faults. Enable it in **Settings → Heat pump** and select the relevant sensors.

### Blinds
A tab of its own (shown when the house has blinds): every blind as a drawn window with the blind lowered to its real position, a position slider and ▲ ■ ▼, grouped by room and floor, plus **Open all / 50% / Close all**. Gates and garage doors stay on Security, so *Close all* never moves them. The Home screen gets a **Blinds** card next to Lights, Climate, Energy and Security.

**Gates are never controlled with the blinds, and opening one needs two taps.** The card checks the device class in Home Assistant, the `locks` list, `type` and the name. A cover it is unsure about is protected like a gate. If a blind is missing here, open its settings in Home Assistant and choose a blind type under "Show as". With your own `rooms`, you can use `type: shade` instead. Never do this for a gate, garage or door. Windows, awnings and dampers are controlled from their room, not with the blinds. No name check is fully reliable, so give every gate the correct device class or add it to `locks`.

### Weather
An animated drawn scene — sun, moon and stars, clouds, rain, snow, hail, fog, wind and storms; the house window lights up at night and the chimney smokes on cold days. Wind with a compass, humidity, pressure, sunrise and sunset, an hourly forecast with a temperature curve and a daily forecast.

| Light | Dark |
|---|---|
| ![](docs/screenshots/weather.webp) | ![](docs/screenshots/weather-dark.webp) |

### Calendar
Upcoming events from your Home Assistant calendars (Google, CalDAV, local…) for the next 14 days, grouped by day: all-day and multi-day events, time and place, a colour per calendar and a *now* marker. Today's next event also appears on the Home screen. For a list of the next events on Home, turn on **Calendar** under **Settings → Home screen cards** (or add `calendar` to the YAML `overview` list); it uses the same calendars as the tab (**Settings → Home and household → Choose calendars**). Every `calendar.*` entity is used automatically (except the bin schedule) — or pick them with `calendar`.

### Energy, Security, Bins

**Security actions.** Open **Security → Customise → Add action** to select a Home Assistant `input_button` or `button`. If Security is unavailable, start with **Settings → Devices → Security**. In Customise, use **Edit** to set a display name, choose an icon, or require a second press. Use the tile arrows to reorder actions. **Start** sends a single press request to Home Assistant. The tile does not report the resulting device state.

**Energy** — power now, electricity, gas and water, price, per-device usage, and an energy flow diagram with solar generation, grid, battery and EV when the relevant data is available. **Security** — alarm mode, windows, leaks, CO, motion, cameras and sensor batteries (low ones in red). **Bins** — collections from [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule) with drawn bins in their colours, what goes out next and when.

| Energy | Security | Bins |
|---|---|---|
| ![](docs/screenshots/energy.webp) | ![](docs/screenshots/security.webp) | ![](docs/screenshots/bins.webp) |

### Formula 1
From [F1 Sensor](https://github.com/Nicxe/f1_sensor): race countdown, the weekend schedule in your time zone, last race podium, driver and constructor standings, circuit facts with a crisp line drawing of the track, and race weather. During a session there is a **live mode**: track status in the flag colour, laps, positions and race control messages. No-spoiler mode is respected.

![Formula 1](docs/screenshots/f1.webp)

### Football
Data from **[Team Tracker](https://github.com/vasqued2/ha-teamtracker)** (ESPN), **[Soccer Live](https://github.com/rononline/soccerlive)** (ESPN / API-Football) or **[Football Hub](https://github.com/Adya84/ha-football-hub)** (FotMob / API-Football), all free in Marketplace (formerly HACS): the next match with a countdown and a stadium drawing, the **live score** with the minute, the last result and **form** (W/D/L), plus the **league table** around your favourite team and upcoming **fixtures** (automatically from Soccer Live, Football Hub, or any entity set in `football`). Teams get Aura shields with initials and colours; logos from the integration are optional.

How to start: install **Team Tracker** and add your team in **Settings → Sport → Add team** in Aura (HA administrator; Aura runs the Team Tracker setup for you) — or install **Soccer Live** or **Football Hub** (also great for domestic leagues not on ESPN, such as the Polish Ekstraklasa) and add your favourite club in Home Assistant; the **Football** tab appears automatically with zero YAML and without duplicating teams tracked in more than one integration. In **Settings → Sport** you choose F1, football, both or none, your favourite team, **spoiler-free mode** and badges. An optional match tile can show in "Now" on Home.

**Other sports.** Team Tracker also covers American football (NFL), basketball (NBA), ice hockey (NHL), baseball (MLB), volleyball, tennis, golf, MMA and more. Every sport shows the game, the live score, form and record; live details follow the sport (NFL: down and possession, MLB: outs, balls and strikes, bases). With several teams the tab shows them all at the top, live games first, and the Home tile follows the next game. In **Settings → Sport** each sport can be switched off on a device. Sensors with the same fields as Team Tracker (for example the NFL integration) are found by themselves; other integrations can be mapped in `sport`.

![Football](docs/screenshots/football.webp)

### People
The header shows *At home 2/6* with an *At home: …* chip (only when someone is home) and a dimmed *Away: …* chip; long lists are shortened (*Anna, Ben +4*). One card per person: name, profile picture, zone badge, the **phone battery** (with a charging hint, red when low) and right below it **where the person is**: the HA zone name (Home, Work, School…) with the address underneath, or outside zones the postcode and town with the street underneath. Tapping it opens the person with the map. All data comes from the Home Assistant Companion app. Optional **health readings** per person, such as heart rate, SpO₂ or steps, appear only when you list them. Everything is detected automatically: Aura follows the `device_trackers` of each `person.*`, finds the phone in the device registry and uses its `battery_level`, `battery_state` and `geocoded_location` sensors (without the registry it tries `sensor.<tracker>_battery_level` etc., and falls back to the tracker's `battery_level` attribute). The tab only appears when Home Assistant has people or pets. Hide it with `hidden_tabs: [persons]` or `persons: false`.

**The address is off by default**, because guests can see a wall tablet. Turn it on in Settings → Home and household → *Address on the People tab*, or with `persons_address: true`. A person listed in YAML with its own `location` always shows it.

In the Companion app, enable the **Battery level**, **Battery state** and **Geocoded location** sensors (App settings → Companion app → Manage sensors).

```yaml
persons:                       # optional, the default is every person.* (or the `people` list)
  - entity: person.anna
    name: Mum                  # optional, default: name from HA
    battery: sensor.pixel_8_battery_level         # optional; false hides the row
    battery_state: sensor.pixel_8_battery_state   # optional, for the charging hint
    location: sensor.pixel_8_geocoded_location    # optional; false hides the row
    health:                    # optional, shown only when listed
      - entity: sensor.pixel_8_heart_rate
        name: Heart rate
      - entity: sensor.pixel_8_oxygen_saturation
        name: SpO₂
        icon: mdi:water-percent   # an Aura glyph (heart, steps, water, moon, fire…) or any mdi: icon
      - entity: sensor.pixel_8_daily_steps
        name: Steps
        unit: steps               # optional, overrides the sensor's unit
  - person.ben                  # short form: everything detected
```

**Pets** appear below the people, in their own *Pets* section, when Home Assistant has a pet tracker: a GPS collar tracker (Tractive, Weenect) or a pet flap (Sure Petcare). Each pet card shows where the pet is and since when (*Away since 14:20*, *Outside since 14:20* with a flap), the tracker battery (red with a reminder to charge or change it from 20 %) and *Show on map*, which opens the tracker with the map. Without a pet tracker nothing changes. Any other tracker, a `person.*` created for the pet, or a presence sensor can be chosen in Settings → Home and household → *Pets*; there you can also hide the section. A person chosen as a pet does not count as a household member.

```yaml
pets:                          # optional; default: pet trackers found in HA. pets: false turns it off
  - entity: device_tracker.minka_tracker
    name: Minka                # optional, default: name from HA without "Tracker"
    picture: /local/minka.jpg  # optional
    battery: false             # optional: a battery sensor, or false to hide the row
  - binary_sensor.felix        # short form, e.g. a pet flap
```

![People](docs/screenshots/persons.webp)

### Media
A dedicated Media tab with a player dialog for supported speakers, soundbars, radios and receivers. See artwork and playback progress, seek, adjust volume or mute, and control shuffle and repeat when supported by the player. Controls adapt to the capabilities reported by Home Assistant.

### Custom tabs
Create up to five personal tabs in **Settings → Menu tabs → Add tab**. Choose a name, icon and optional header picture, then add and arrange entity tiles through Customise. Use them for a garden, workshop, favourite devices or any other collection of entities. Custom tabs are saved to your Home Assistant account. See [Change devices without YAML](#change-devices-without-yaml) for details.

**Parcels tile.** With [ha-parcel-integrations](https://ha-parcel-integrations.github.io/carriers/) (PostNL, DHL, DPD, GLS, UPS, Cainiao and more, ideally with Parcel Aggregator), add a parcel sensor with **Add tile**, for example *Parcel Aggregator Incoming parcels*. Instead of a number it shows the parcels: needs attention, out for delivery today (with the time window), ready for pickup (with the pickup point), on the way and recently delivered. Tap a parcel to open the carrier's tracking page. On an incoming tile, **Track a parcel** adds one by tracking number for every carrier that offers it (`track_parcel`; postcode and contents only where the carrier asks for them), and **×** (tap twice) stops tracking where the carrier has `untrack_parcel`. Pick the **Parcels** picture as the header of your custom tab, and its text sums up the parcels (needs attention, out for delivery today, next delivery). It works the same as an extra tile on the other tabs. For a short summary on Home, turn on **Parcels** under **Settings → Home screen cards** (or add `parcels` to `overview`); tapping it opens your custom tab with the parcels tile, or a list.

### Settings
Theme (light, dark, automatic — light from sunrise, dark after sunset), **language** (one list: same as Home Assistant, Polski, English, Deutsch, Română, Nederlands, Français, Čeština, Svenska, Italiano, Ελληνικά, Dansk, ไทย, Slovenčina, Русский, Português, Español, Magyar, Українська), **animations** (always, stop after 2 min without touch, off), **show / hide tabs** (remembered on each device, like the theme; set `hidden_tabs` for a default everywhere), a **ready-made configuration** to copy, a **settings backup** (copy to clipboard or save as a `.json` file, restore from text or file; Home Assistant backups include these settings too), and a link to Home Assistant settings.

![Settings](docs/screenshots/settings.webp)

## Installation

### Marketplace (formerly HACS) — recommended
Since Home Assistant 2026.11, HACS is built into Home Assistant as **Marketplace**. Aura domu is in its default list.

**Home Assistant 2026.11 or newer (Marketplace):**
1. Go to **Settings → Marketplace** and search for **Aura domu**.
2. Open it → **Install**, then hard-refresh the browser (Ctrl+Shift+R).

**Older Home Assistant (HACS):**
1. Open **HACS** and search for **Aura domu**.
2. Open it → **Download**, then hard-refresh the browser (Ctrl+Shift+R).

Marketplace and HACS add the dashboard resource for you and tell you about new versions. If you manage dashboard resources in YAML, add the resource line the install window shows. Installed Aura with HACS before? After you update Home Assistant to 2026.11, Marketplace takes it over with its resource, so there is nothing to reinstall. Added it earlier as a custom repository? You can remove that entry, because Aura domu is in the default list. More: [Marketplace in the Home Assistant docs](https://www.home-assistant.io/integrations/marketplace/).

### Manual
1. Download `aura-domu.js` from the [latest release](../../releases/latest) to `/config/www/aura-domu.js`.
2. **Settings → Dashboards → ⋮ → Resources → Add resource**: `/local/aura-domu.js?v=0.19.52`, type **JavaScript module**.
3. Change `?v=` after every update — browsers cache `/local` files for up to 31 days.

### Add the dashboard
Create a new dashboard from scratch, open **⋮ → Edit dashboard → ⋮ → Raw configuration editor** and paste:
```yaml
views:
  - title: Home
    path: dom
    type: panel
    cards:
      - type: custom:aura-domu
```

## Zero-config start

`type: custom:aura-domu` alone shows the whole dashboard. The card builds it from your Home Assistant **areas**:

| What | From |
|---|---|
| **Rooms** | Each area: lights (and switches with "light / lamp / LED" in the name, except outlets and names that point to another device, such as a kettle or a fan), fans, thermostats, media players, **cameras** (with a live snapshot), window and door sensors, leak, motion and CO sensors, air purifiers; room temperature and humidity from a room sensor. Diagnostic and hidden entities are skipped.; robot vacuums, and washers, dryers, dishwashers, coffee machines and ovens that report a status sensor. Detection works in any language: Home Connect, Miele & Co. are recognised by the sensor's translation key or its cycle states (`run`, `finished`…), Polish, English and German device names are understood, and Bosch/Siemens models without a telling name are recognised by their model code. Status text comes translated from Home Assistant, and the end of a programme shows an event (*Dishwasher finished*, *Coffee is ready*…). Appliance cards show door, start time, duration, end time, progress, a programme picker with Start (only when remote start is allowed on the appliance) and Stop/Pause while running; values that are unavailable while idle are hidden. Tested on real hardware with a Siemens dishwasher (Home Connect); washers, dryers, coffee machines, ovens and the Miele, SmartThings and LG ThinQ integrations are covered by tests with realistic entity sets, feedback from real devices is welcome. |
| **Security** | Windows, leaks, CO, motion, cameras and alarm from all areas, plus the batteries of those sensors.; locks, gates and garage doors; household members (`person`). |
| **Heating** | Heating thermostats (air conditioners excluded), one circuit per room, floor heating separately; the main thermostat is recognised by integration (Nest, Ecobee, Tado…). When HA has no heat source (no boiler or heat pump integration, no boiler-controlling thermostat such as Nest or Ecobee, no gas in `energy_page`, no entity named like a boiler or burner), the tab is built without the boiler card (`system: rooms`) whatever the thermostat model, and is hidden by default, because Climate already shows every thermostat; turn it on in Settings → Tabs in the menu. **Settings → Home type** (Automatic / House with boiler / Flat without boiler) overrides the detection. |
| **Weather, Calendar, Bins, F1** | When you have a weather entity, a calendar, Waste Collection Schedule (or your own `bins.schedule`) or F1 Sensor. |

> Assign your devices to areas (**Settings → Areas**) and the rooms build themselves.

**Settings → Ready-made configuration** shows everything the card picked as YAML: **Copy** it and paste it into the dashboard editor (**Edit dashboard → ⋮ → Raw configuration editor**). Then just rename things, add devices (washer, printer, litter box…) and remove what you don't need.

### Virtual devices

On Home Assistant 2025.12 or later, an admin can open **Settings → Devices in Aura → Add virtual device** in auto mode. Choose a room and icon, add entity rows, and optionally choose a primary status. For example, group temperature and humidity sensors in a greenhouse tile and use **Customise** to adjust your personal view. Auto-discovered tiles stay visible by default. Aura keeps references to missing entities and rooms so you can edit the device when needed.

All users of the same dashboard share the definitions. Admins can edit, remove, and back them up in **Devices in Aura**. Personal Aura backups cover personal Customise settings. Shared saves require a connection to Home Assistant. If Aura detects another admin's edit, it keeps your draft and lets you review it before saving again. Home Assistant's shared storage has no atomic conflict protection.

## Change devices without YAML

If Aura gets a device wrong, open **Customise** in its room, or find it in **Settings → Devices in Aura**. You can change its name, category and room, or hide it. This does not change anything in Home Assistant. The changes are saved to your HA user account and apply on all your devices.

**Section ordering.** Customise lets you move and reset sections independently on Rooms, Covers, Media, Climate and Security. Section order is saved to your HA account without changing Home, individual tile order or YAML. Security section visibility remains specific to each device.

**Own tabs.** **Settings → Menu tabs → Add tab** creates an empty tab with your own name and icon (up to 5, none by default). Open it, tap the gear and add tiles for any entity with **Add tile**. Aura sorts them by type and uses its usual tiles: lights with dimmer, switches, blinds and gates with their buttons, thermostats, media, scenes and scripts with one-tap start, sensors and cameras. Arrows change the order, **Remove** takes a tile away. Icons: the Aura icons, about 110 Home Assistant icons with a search, any MDI icon by name (`mdi:flower-tulip`) or an own picture from the HA `www` folder (`/local/…`). The picture on top can be one of the Aura pictures, none, or an own picture. Name, icon, picture and tiles are saved in your HA account in a section of their own, so they survive updates, a new device or a cleared browser cache. The button next to the tab in Settings renames it, changes icon and picture or deletes it.

**A wall switch that controls a light:** choose the **Light** category. If Aura does not know where to show it, it asks you to choose a room. Unfinished devices are listed under **To check**. Choosing only a room does not turn an ordinary switch into a light.

**What the light buttons control:** "Turn all off" and the room light button control only lights. The room button uses only that room's lights.
1. `exclude_lights`, hidden devices and the **Other** category are never included. The **Fan** category is not treated as a light.
2. Devices you set to **Light** are included once they are in a room.
3. With your own `rooms`, the room's `lights` are included, except items with `type: fan`. `light_switches` does not add devices to a room.
4. In automatic mode, `light.*` entities and switches from `light_switches` are included if they have an area, along with switches recognised by name. Outlets (`device_class: outlet`) and names that point to another device, such as a kettle, heater or fan, are not recognised automatically. No name filter is perfect, so check the lights in each room. If something is not a light, set its category to **Other**.

**Wall tablet:** on a low, wide screen, the top of Home shrinks so the *Now* cards fit if there is enough room. In **Settings → This screen**, choose **Fit to screen**, **Large**, **Compact** or **Hidden** for the top section. When hidden, it still appears for an event or an alarm. You can also set the size of everything from 80% to 120%. Under **Home screen cards**, choose which *Now* cards to show and in what order. Each device has its own settings.

To show the next collection on Home, turn on **Bins** under **Settings → Home screen cards** or add `bins` to the YAML `overview` list.

**Reset this screen:** go to **Settings → This screen → Restore defaults** and tap twice. This resets only the settings of this screen: theme, language, menu, animations, tabs, the top of Home, size and Home screen cards. If you cannot open Settings, add `#reset` to the end of the dashboard address.

## Configuration

Once you list your own `rooms`, the card shows **only those entities**.

```yaml
type: custom:aura-domu
weather_entity: weather.home
climate_entity: climate.living_room
power_entity: sensor.house_power
scenes: [scene.evening, scene.movie, scene.good_night]
rooms:
  - id: living
    name: Living room
    temperature: sensor.living_temperature
    humidity: sensor.living_humidity
    lights:
      - {entity: light.living_ceiling, name: Ceiling}
      - {entity: switch.living_lamp, name: Lamp}
    climate:
      - {entity: climate.living_room, name: Thermostat}
    media:
      - {entity: media_player.living_tv, name: TV}
    sensors:
      - {entity: binary_sensor.living_window, name: Window, type: window}
```

| Example | Contents |
|---|---|
| [`examples/minimal.yaml`](examples/minimal.yaml) | Zero-config start |
| [`examples/aura-domu.yaml`](examples/aura-domu.yaml) | Full dashboard with every tab |
| [`examples/rooms-and-devices.yaml`](examples/rooms-and-devices.yaml) | Rooms and devices: washer, dryer, 3D printer, litter box, feeder, purifier |
| [`examples/tabs.yaml`](examples/tabs.yaml) | Heating, Energy, Security, Bins, F1, hidden tabs |
| [`examples/bins.yaml`](examples/bins.yaml) | Bin collection without an integration (colour, start date, every N days) |
| [`examples/bins-kinds.yaml`](examples/bins-kinds.yaml) | Own name, colour and icon per waste type |
| [`examples/calendar.yaml`](examples/calendar.yaml) | Calendar tab: which calendars, names, colours, how many days |

## All options

### Card
| Option | Description |
|---|---|
| `title` | Name in the top-left corner (default "Aura domu"). |
| `name` | Name in the greeting (default: your HA user). |
| `greeting_entity` | A sensor whose state is the whole greeting, for example a template "Good morning, Anna and Ben" for a wall tablet with a technical account. Also in Settings → Home and household. |
| `weather_entity` | Weather entity (default: the first one found). |
| `climate_entity` | Thermostat on the *Climate* tile of the home screen. |
| `power_entity` | House power draw (W or kW). |
| `price_entity`, `price_cheap`, `price_expensive` | Electricity price and the colour thresholds. |
| `scenes` | Scenes under the orb: `scene.x` or `{entity, name, icon}`. |
| `rooms` | Room list (below). Without it: rooms from HA areas. |
| `climate` | Extra thermostats on the Climate tab: `[{entity, name}]`. |
| `heating_page`, `energy_page`, `security_page` | Heating, Energy, Security tabs — see [`examples/tabs.yaml`](examples/tabs.yaml). |
| `football` | Football tab (Team Tracker, from Marketplace, formerly HACS). `{team: sensor.x, standings: sensor.y, fixtures: sensor.z}`: favourite team, and entities with a league table (`standings` list) and fixtures (`fixtures` list). Without it, Aura finds them by itself. Choose the sport, team, spoilers and badges in **Settings → Sport**. |
| `sport` | Other sports and integrations. `teams`: extra team sensors. `sources`: a sensor from another integration, with `entity`, `sport` (e.g. `hockey`), `attributes` (Aura field: sensor attribute, e.g. `team_name: home`, `opponent_name: guest`, `team_score: home_goals`, `opponent_score: guest_goals`, `date: start`) and `states` (`PRE`/`IN`/`POST`: the sensor's states, e.g. `IN: running`). `profiles`: add or change a sport without new code, e.g. `handball: {name: Handball, live: [{attribute: suspensions, label: Suspensions, format: pair}]}` (`format`: `text`, `pair` = team_X – opponent_X, `side`, `bases`, `pct`). |
| `energy_page.devices` | Your own device list for the Energy tab. Without it, the card shows the devices from the Home Assistant Energy dashboard. Use `[]` to hide them. Gas from the Energy dashboard is used unless you set `gas_today_kwh` or `gas_today_m3`. |
| `energy_page.costs` | Optional `energy_page.costs` object with `price`, `currency`, `grid`, `home`, `cost` and `devices`. Use `costs: false` to disable this section. Grid and home are energy statistic IDs. The cost and device mappings point to cumulative currency statistics, not live prices or power. |
| `energy_page.invert` | Power sensors that count the other way (for example a battery that shows plus while charging). The same as the ⇅ button in **Settings → Energy sensors**, where you can also pick power sensors with no YAML. |
| `energy_page.grid_import_power`, `grid_export_power`, `battery_charge_power`, `battery_discharge_power` | For inverters (for example Growatt) that report grid import and export, or battery charge and discharge, as two positive sensors. Aura works out the difference itself, so no net helper sensors are needed. Lists pair up by position for several grids or batteries. `grid_power` / `battery_power` win when both are set. Also in **Settings → Energy sensors → Separate sensors**, and found by themselves when one inverter has both. If the HA Energy dashboard already has two power sensors for the grid or battery, Aura uses them without any setting. |
| `energy_page.forecast` | Solar forecast tile on the Energy tab: today, rest of today, tomorrow and the day after, next to what the panels made so far (from the HA Energy dashboard). Found by itself for **Forecast.Solar**, **Solcast** and **Open-Meteo Solar Forecast** (several Forecast.Solar planes are added up). Your own sensors: `{today, remaining, tomorrow, day_3, power_now, next_hour}` (kWh or W). `forecast: false` hides the tile; each user can also turn it off in **Settings → Solar forecast**. |
| `energy_page.ev` | Cars: `[{name, soc, power, range, charging}]`. Teslas and other cars in HA are found by themselves. Add any of `subtitle, charge_limit, time_to_full, energy_added, plugged_in, state, shift_state, speed, location, locked, sentry, openings {label: entity}, inside_temp, outside_temp, climate_on, tyres {fl, fr, rl, rr}, tyre_unit (bar, psi, kpa), tyre_warnings, odometer, software, update, charger_status, image` and the Energy tab shows a full car card with a picture, charging and driving animations. `card: false` keeps only the small tile; `ev: false` hides cars. |
| `heating_page.boiler_on_power` | With a power sensor as `boiler:` (for example a Shelly 1PM), the boiler counts as heating only above this many watts. Default: 30. `pump_name` gives the `pump:` row your own name. With a `pump:` set, active circuits follow the pump, so an on/off burner does not make them blink. The "Gas today" tile shows only when there is gas (`gas_kwh`, `energy_page.gas_today_kwh` or gas in the HA Energy dashboard). `comfort` / `eco` (default 22/21 and 18/18 °C) are set on all thermostats, so match them to your presets. |
| `heating_page.heat_pump` | Optional, off by default. Turns on a heat pump tile on the Heating tab (Settings → Heat pump does the same without YAML). Each key is one row: `status`, `power`, `modulation`, `flow_temp`, `return_temp`, `flow_target`, `hot_water` (`water_heater` or a temperature sensor), `energy_today`, `heat_today`, `cop`, `defrost`, `aux_heater`, `fault`. Rows you leave out are filled in only when exactly one sensor of the heat pump fits (by name in several languages, e.g. flow / Vorlauf, return / Rücklauf, defrost / Abtauung, fault / Störung, or the same HA device); otherwise they stay hidden until you pick one in Settings. Without `cop`, Aura shows today's COP from `heat_today` / `energy_today`. Without `boiler:`, the heat pump `power` decides heating / standby (above 50 W, or `boiler_on_power`). |
| `heating_page.system` | `boiler` (default for your own `heating_page`): boiler card, circuits and boiler run time. `rooms`: room thermostats only, for a flat or district heating without a boiler in HA. `auto`: decide like the automatic setup. Set here, it wins over Settings → Home type. |
| `heating_page.hide_tiles` | Tiles to leave out of the Heating tab: any of `modes` (Heating mode), `runtime` (Boiler runtime today), `plan` (Heating plan). Default: all shown. **Settings → Tiles on the Heating tab** hides more tiles per HA account, or shows a tile hidden here again. |
| `heating_page.boiler_control` | `true` adds an on/off button to the boiler tile when `heating_page.boiler` is a `switch` or `input_boolean` (e.g. a relay that drives the boiler). Two taps: the first one arms, the second one switches. Default: `false` (tile stays read-only). **Settings → Tiles on the Heating tab** does the same per HA account and wins over this. |
| `bins` | `{calendar, sensor, types, kinds, schedule, today_until}` — Waste Collection Schedule is detected automatically. `kinds`: own name, colour and icon per waste type (also under **Settings → Waste types**), see [`examples/bins-kinds.yaml`](examples/bins-kinds.yaml). `today_until: "12:00"`: from that time on, today's collection is done and the next one is shown (default: all day; also under **Settings → Today's collection**). `calendar` can be one calendar or a list (e.g. one calendar per bin colour); also under **Settings → Bin calendars**. **No integration?** Use `schedule`: a list of bins with `color`, `type`, `start` (first collection) and `every` (days) or `weeks`, or one-off `dates` — see [`examples/bins.yaml`](examples/bins.yaml). |
| `f1` | Override F1 Sensor entities, e.g. `{led: automation.f1_flags}`. |
| `calendar` | `{entities, days}` — calendars for the Calendar tab (`entity`, `name`, `color`), default: every `calendar.*` except the bin schedule; `days` 1–60 (default 14); `calendar: false` turns the tab off. |
| `light_switches` | Switches that control lights but are not recognised automatically (no "light / lamp / LED" in the name, or a lamp on a smart plug), e.g. `[switch.sonoff_1, switch.wall_kitchen]`. They are shown as lights in their area, next to the ones found by name. Each switch must be assigned to an area. With your own `rooms`, add the switch to that room's `lights` instead. |
| `security_page` | Your own Security section (`windows`, `motion`, `leaks`, `co`, `locks`, `cameras`, `alarm`…). Smoke, carbon monoxide, gas and water leaks always show a persistent alarm, even if the sensor is not listed here. Sensors hidden in Home Assistant are not included, unless you list them here. `safety` and `tamper` sensors only show a persistent alarm if you list them here. |
| `security_page.alarm` | One `alarm_control_panel` or a list, for example the sections of a Jablotron (`[alarm_control_panel.house, {entity: alarm_control_panel.garage, name: Garage}]`). With several, the Security tab shows one chip per section, the big text shows the shared state ("Armed 2/3" when they differ) and a triggered section raises the alarm. Without YAML all alarm panels are found. |
| `exclude_lights` | Entities that must never be treated as lights or controlled together with them, e.g. `[switch.kettle_led]`. Takes priority over `light_switches` and room `lights`. |
| `overview` | Which *Now* cards the Home screen shows and in what order, e.g. `[lights, climate, covers, security]`; default `[lights, climate, energy, security, covers]` (cards without data hide themselves). |
| `parcels` | Parcel sensors for the **Parcels** card on Home: `sensor.x` or `{entities: [...]}`; `false` turns the card off. Default: the Parcel Aggregator sensors, or else all carriers' incoming sensors (without duplicates). |
| `home_header` | Default for the top of Home: `auto` (default, fits low, wide screens), `full`, `compact` or `hidden`. A choice made in **Settings → This screen** wins on that device. |
| `scale` | Default size of the whole card in percent: `80`, `90`, `100` (default), `110` or `120`. A choice made in **Settings → This screen** wins on that device. |
| `room_menu` | Set to `true` to show the quick menu on room tiles (off by default). Tap a small icon, or hold the bulb, to open a round menu for lights, temperature or blinds. Gates, doors, locks and unrecognised covers are never in this menu. A choice made in **Settings → This screen** wins on that device. |
| `hidden_tabs` | Hidden tabs: `rooms`, `climate`, `heating`, `covers`, `media`, `weather`, `calendar`, `energy`, `security`, `persons`, `bins`, `f1`, `football`. |
| `confirm_toggles` | Ask before switching (tap again within 5 s): `true` for all lights and switches, or a list of entities, e.g. `[light.hall, switch.heater]`. You can also turn it on for one device in the card: **Customise** → tap the device → **Confirm before switching**. Off by default. |
| `media_pins` | Media players pinned to Home by default, for example `[media_player.kitchen_radio]` (up to 3). A choice made on the Media tab wins on that device. |
| `tab_order` | Default order of the tabs, for example `[energy, rooms, climate]`. Tabs you don't list follow in the usual order. Home is always first and Settings last. A choice made in **Settings → Menu tabs** wins on that device. |
| `notices` | Notices bar on Home. `false` turns it off; `{ha: false, open: false, done: false}` turns off single sources; `open_minutes: 5` sets when an open window or door shows; `updates: true` adds available Home Assistant updates (administrators only, off by default); `done_keep: true` keeps a finished appliance until you dismiss it (otherwise 12 h, also when the sensor shows "finished" only for a few minutes); `entities: [binary_sensor.mailbox, {entity: input_boolean.guests, text: "Guests are here"}]` adds your own; `notices: [sensor.my_notices]` is the short form for own sources only (see [Own notices](#own-notices)). Choices in Settings win. |
| `event_entities` | Custom orb events: `{sensor.x: {to: "done", title: "…", text: "…"}}`. |
| `nav` | Menu layout: `top` (default), `side` (icon rail on the left, from 760 px wide) or `bottom` (tab bar for phones with *More*). Each device can override it in **Settings → Menu**. |
| `nav_bottom` | The four tabs of the bottom bar, e.g. `[home, rooms, heating, energy]`; the rest are under *More*. |
| `air_quality` | `{entities: [...]}` — outdoor air-quality sensors for the Weather tab; default: detected from GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap…; `false` turns it off. |
| `kiosk` | `true` = full screen: no Home Assistant header or sidebar while the Aura dashboard is open (off by default). Can be overridden per device in **Settings → Full screen**. `?disable_km` in the address shows the menu. |
| `screensaver` | Seconds without touch before the screensaver starts (10–86400, off by default). Per device: **Settings → Screensaver**. |
| `screensaver_style` | `clock` (orb and rings, default), `station` (station and weather), `horizon` (horizon), `oled` (minimal OLED black) or `black` (black screen). |
| `home_columns` | Number of columns on the Home screen on wide displays (`auto`, `3`, `4` or `5`; default `auto`). Can be overridden per device in **Settings → This screen → Home screen columns**. Phones always keep 2 columns. |
| `pollen` | `{entities: [...]}` — pollen for the Weather tab; default: detected from pollen integrations in Home Assistant (DWD Pollenflug, Google Pollen, AccuWeather, Tomorrow.io, Polleninformation.at…). Without them, Settings → Home and household → Pollen from the internet (or `{web: true}`) fetches pollen from Open-Meteo for the home location (Europe only, sends the rounded location to Open-Meteo, off by default); `false` turns it off. |
| `idle_animations` | Seconds without touch after which looping animations stop (default `120`; `0` = always animate; `false` = no looping animations). A tap, a doorbell or an alarm wakes them up. Can be overridden per device in **Settings → Animations**. |
| `persons` | The **People** tab: a list of `{entity, name, battery, battery_state, location, health}` (see [People](#people)); every field except `entity` is optional and detected from the Companion app; `false` turns the tab off. Default: the `people` list or every `person.*`. |
| `persons_header` | Top of the People tab: `auto` (default: *At home 2/6* with *At home: …* and a dimmed *Away: …* chip, shortened like *Anna, Ben +4*), `summary` (only the count) or `none` (no picture on top). The gear beside the title still wins on each screen. |
| `persons_address` | `true` shows the street and town on the People cards. Off by default; also in Settings → Home and household. |
| `persons_since` | `true` adds since when a person is in their zone to the People cards (*Away since 08:25*). Off by default. |
| `people` | Household members for the Home chip (*At home 3/4*) and the Security tab; default: every `person.*`; `people: false` hides them. |
| `language` | `en`, `pl`, `de`, `ro`, `nl`, `fr`, `cs`, `sv`, `it`, `el`, `da`, `th`, `sk`, `ru`, `pt`, `es` or `hu`. Default: the language of your HA profile, or `en` if it is not available. A choice made in **Settings → Language** on a device wins over this. |
| `labels` | Optional translations for your own names and descriptions. For example, `labels: {en: {Salon: Living room}}`. Use the exact original text as the key. Missing labels keep the original name. |
| `load_font` | `false` disables the Inter Tight font from Google Fonts. |

### Own notices
Anything you can put in a template can show up in the notices bar, for example weather warnings or "gate open". Add the sensor with `notices: [sensor.my_notices]` (short form) or in `notices.entities`, or pick it in **Settings → Notices on Home**.

- An `on`/`off` entity (binary sensor, `input_boolean`, switch) shows while it is on.
- A sensor with text shows its state, unless the state is empty, `off`, `none`, `ok` or `0`.
- A sensor with a **list** shows one notice per item. The list is read from the attribute `notices` (also `messages`, `warnings`, `alerts`, `items`), from the attribute you name with `attribute:`, or from a JSON list in the state. An item is a text or `{title, text, severity, icon}`; an item with only `text` is fine too, and `message`/`description` work for the text, `level` for the severity.
- `severity: warning` colours the icon orange, `severity: alert` red and puts the notice first. `icon` is an `mdi:` icon or one of Aura's icons. Both can also be set per entity in YAML.
- The bar sorts itself in three steps, no setup needed: alerts first, then warnings (for example a window left open), then everything else. Binary sensors get their level from their type: smoke, gas, CO, leak are alerts; problem, door, window are warnings.
- × hides a notice on this account until its content changes.

```yaml
template:
  - triggers:
      - trigger: state
        entity_id: [cover.gate, binary_sensor.storm_warning]
      - trigger: homeassistant
        event: start
    variables:
      notices: >
        {% set n = [] %}
        {% if is_state('cover.gate', 'open') %}
          {% set n = n + [{'title': 'Gate open', 'icon': 'mdi:gate-open', 'severity': 'warning'}] %}
        {% endif %}
        {% if is_state('binary_sensor.storm_warning', 'on') %}
          {% set n = n + [{'title': 'Storm warning', 'text': state_attr('binary_sensor.storm_warning', 'headline'), 'severity': 'alert'}] %}
        {% endif %}
        {{ n }}
    sensor:
      - name: My notices
        unique_id: my_notices
        state: "{{ notices | count }}"
        attributes:
          notices: "{{ notices }}"
```

The list is built once in `variables`, so the state (number of notices) and the attribute always match. List the entities your notices depend on under `entity_id`.

```yaml
notices:
  entities:
    - sensor.my_notices
    - {entity: sensor.dwd_warnings, attribute: warnings, severity: warning, icon: mdi:weather-lightning}
```

### Energy costs
Open **Energy → Energy cost settings** to enter a fixed price per kWh, choose the currency and optionally provide IDs for grid import, total home consumption or cumulative electricity cost. Existing HA Energy grid sources are used automatically. Supported HA-generated cost statistics and explicit cost statistics take precedence over estimates. The current price of a dynamic tariff, such as Octopus Agile, is displayed where available without being applied to historical usage.

The section shows today's and month-to-date readings. The average divides the month's recorded or estimated import cost by elapsed calendar days including today. This is an import-cost summary, excluding export credits and separately recorded standing charges. A fixed estimate assumes the selected price was valid throughout the period. Device costs appear separately when a cumulative monetary statistic is available. Missing readings and incompatible currencies show a dash.

### Illustrated tabs and room pictograms
Open the gear beside a tab title to choose **Large**, **Small** or **Hidden**. The choice is saved per screen and tab. **Security → Customise** has a separate illustration control. A missing Security reading is shown as incomplete data. Room pictograms depend on the room name.

**Your settings survive updates.** Aura settings (saved to your HA account or this screen) and your dashboard YAML stay. An update replaces only `aura-domu.js`, so don't edit that file by hand: put changes in YAML or Settings instead.

With Marketplace (formerly HACS), update Aura Domu there and refresh the dashboard. For a manual installation replace the module file and update its resource URL to `/local/aura-domu.js?v=0.19.52`. Keep the existing dashboard YAML and browser settings.

### Room (`rooms[]`)
| Option | Description |
|---|---|
| `id`, `name`, `subtitle` | Id (URL `#pokoje/id`), name and subtitle. |
| `temperature`, `humidity` | A sensor, a `climate.*` entity (uses `current_temperature`) or `entity#attribute`. |
| `lights` | `{entity, name, type}` — `type: fan` is shown but not counted as a light. |
| `sockets` | `{entity, name, power}` — smart plugs: on / off and power use (`power`, or a power sensor of the same device). Without it, Aura adds plugs it finds in the HA area with the same id or name (not ones already listed in `rooms`); `sockets: []` turns this off. |
| `climate` | `{entity, name, note}` — thermostats and air conditioners. |
| `media` | `{entity, name, volume_entity, speaker}` — play / pause and volume. |
| `covers` | `{entity, name, type}` — position and ▲ ■ ▼ as the cover supports them. Use `type: gate`, `garage` or `door` for an entrance. Use `type: shade` **only** for a blind that the card does not recognise. It never overrides a gate, garage or door class from Home Assistant, or the `locks` list. |
| `floor` | Floor name for grouping on the Rooms tab (zero-config: taken from the HA area's floor). |
| `cameras` | `{entity, name}` — camera snapshot (refreshed every 30 s); tap for the live view. Also in `security_page.cameras` as `entity`. |
| `sensors` | `{entity, name, type}` — `type`: `window`, `leak`, `motion`, `co`, `battery`, `pm`, `aq`. |
| `devices` | `{type, name, status, …}` — `type`: `washer`, `dryer`, `dishwasher`, `coffee`, `oven`, `vacuum`, `printer`, `purifier`, `pet_feeder`, `litter_box` (`vacuum` takes the `vacuum.*` entity and shows Clean / Pause / Dock as the robot supports them); any other entity fields (`remaining`, `progress`, `filter`…) are shown as rows; `switches`, `problems` and buttons (`pause`, `resume`, `stop`, `feed`, `clean`, `power`, `light`). |

## Full-screen dashboard
No HA header or sidebar, as in the screenshots. The simplest way: **Settings → Full screen → On** on the tablet (remembered on that device) or `kiosk: true` in the card configuration (for every screen). No add-on needed. The header and sidebar are hidden only on the Aura dashboard; they stay visible in dashboard edit mode and with `?disable_km` in the address. **Show HA menu** in Settings brings the menu back.

For a wall tablet there is also a **screensaver** (Settings → Screensaver or `screensaver: 300`). Choose from five styles: **Orb and rings**, **Station and weather**, **Horizon**, **Minimal** (OLED black) and **Black screen**. It starts after the chosen time without touch. A tap closes it without switching anything underneath; the doorbell and alarms close it too. The text moves slightly every minute to avoid screen burn-in.

You can still use the [kiosk-mode](https://github.com/NemesisRE/kiosk-mode) add-on instead — then add at the top of the dashboard YAML:
```yaml
kiosk_mode:
  kiosk: true
```
HA settings are then reached from the card's **Settings** tab. To edit the dashboard, add `?disable_km&edit=1` to the URL or use the **Edit dashboard** button in Settings. **Show HA menu** brings back the HA sidebar.

## FAQ

**"Custom element doesn't exist: aura-domu".** The browser has an old copy cached — hard-refresh (Ctrl+Shift+R); for manual installs bump `?v=` in the resource URL.

**It works in the browser, but the Home Assistant app shows an error or an old version.** The app keeps its own copy of the dashboard files. Clear it: **Android:** sidebar → Settings → Companion app → Troubleshooting → **Reset frontend cache**. **iPhone/iPad:** sidebar → App configuration → Debugging → **Reset frontend cache**. Then close the app completely and open it again. For manual installs also bump `?v=` in the resource URL after every update.

**A tab is missing.** Tabs without data hide themselves (e.g. Bins without Waste Collection Schedule). Also check **Settings → Menu tabs**.

**Too much or too little in a room.** In zero-config mode the card uses your areas. Copy the ready configuration, remove what you don't need and add what is missing.

**Does the card change anything on its own?** No. It only controls what you tap. Opening a gate, a door or a lock, and starting or stopping an appliance, need a second tap. It never edits your dashboard configuration.

## Feedback
This is a beta — every comment helps: [report a bug or suggest a change](../../issues/new/choose). With a bug, please include the card version (the browser console shows `AURA-DOMU v…`), your HA version and the relevant part of your config, without passwords or tokens.

## 💛 Special thanks
A big thank you to the people who help make Aura domu better:

- **Sebastian Plesch** ([@phx2k5](https://github.com/phx2k5)): co-developer of Aura domu. He builds new features and fixes through pull requests on GitHub, completes the translations, and turns ideas and feedback from users into real improvements.
- **Michael Dias**: for testing Aura domu, finding bugs, and sharing detailed feedback and great ideas.
- **Leszek Koźmiński**: for suggestions, tips and ideas that made Aura domu better.

## Support the project

<p align="center"><a href="https://buymeacoffee.com/krystianokris"><img alt="Buy me a coffee" src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" height="40"></a><br><sub>Aura domu is free, and all features are available to everyone. If you enjoy it, you can buy me a coffee. It's completely optional. Ideas, bug reports and translations help just as much. Thank you!</sub></p>

## License
[MIT](LICENSE)
