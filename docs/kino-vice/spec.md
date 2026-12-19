# KINO VICE — Product Specification

> **Version:** 0.1 (vertical slice)
> **Status:** approved scope, not implemented
> **Last updated:** 2026-12-13
> **Companion docs:** `PLAN.md`, `season-1-bible.md`, `world-map.md`,
> `economy.md`, `test-matrix.md`, `context/memory/architecture.md`.

## 1. Vision

KINO VICE is a single-player, offline, third-person open-world crime and
tycoon game set in **Bahía de Kino** and the fictional inland city of **Hillo**,
Sonora, Mexico. The player follows the **Ortega family** across five decades
(1958–2009), building a business empire from a corner grocery store while
navigating corruption, labor unrest, smuggling, tourism and development.

The tone is sun-bleached noir: dusty streets, sea light, hand-painted signs,
family loyalty and quiet violence. It is not a parody and not an educational
product. No Claude, DevHack, course, quiz or online ranking content ships.

### Pillars

1. **Place over spectacle.** Kino and Hillo feel like real Sonoran towns:
   adobe, cardón, sea, mine, fields, port.
2. **Empire with consequences.** Every business is bought, stocked, staffed and
   defended; money changes the story.
3. **A life in years.** One mission per year; the world and the family age.
4. **Drive, work, hustle.** The core loop is mission → business → minigame →
   free roam → next year.
5. **Offline and ownable.** One folder, local assets, local saves, no account.

## 2. Platforms and audience

- Desktop browser (Chrome/Edge/Firefox/Safari) with WebGL2; mobile browsers with touch.
- Four input methods: keyboard, mouse, gamepad and on-screen touch controls.
- 16+ tone: crime, alcohol, tobacco, violence, no explicit content.
- Spanish (Mexico) first; English UI later. Code and docs in English.

## 3. Saga structure

| Season | Years | Missions | Theme | Protagonist |
|---|---|---|---|---|
| **1** | 1958–1969 | 12 | Arrival, mine, port, first empire | Tomás Ortega |
| **2** | 1970–1979 | 10 | Agricultural/industrial boom, first crisis | Ortega children |
| **3** | 1980–1989 | 10 | Tourism, marina, debt crisis | Ortega children |
| **4** | 1990–1999 | 10 | Cybercafé, NAFTA, Hillo expansion | Tomasito Ortega |
| **5** | 2000–2009 | 11 | Casino/hotel, development, finale | Vale Ortega |

Total: **53 missions**, one per year. Free roam between missions. The map is one
terrain with era layers; the city changes at season boundaries, not every year.
Businesses and the family fortune persist across generations.

**Prequel campaign:** *SOL DE PLOMO* (1954, Mateo Valenzuela, 53 missions)
runs before the saga; see `sol-de-plomo-gdd.md` and `sol-de-plomo-missions.md`.
Together the two campaigns are **106 missions** across two sagas, played like
GTA DLC: separate protagonists and eras, shared world and canon.

## 4. Season 1 (1958–1969)

- Tomás and Rosa Ortega arrive in Kino with a truck, $800 and a baby on the way.
- Tomás works the fishing cooperative, the Hillo mine and the port.
- Rosa runs the abarrotes and becomes the family's financial brain.
- **Marisma**, a foreign-backed entrepreneur, arrives to build the port, the
  hotel and the first marina; she is mentor, partner and eventual threat.
- The Noriega brothers run smuggling through Hillo and the estuary.
- The season ends with the 1969 heist that gives the Ortegas their first big
  stake and sets up the 1970s.
- Full mission table in `season-1-bible.md`.

## 5. First build — vertical slice (VS)

**Era:** 1958–1960.
**Playtime:** ~45–75 minutes.
**Map:** Kino Viejo + Malecón, Hillo Centro + Mina, the Camino Viejo corridor
and fields. The rest of the 1.6 km × 1.6 km region exists as low-detail
backdrop.
**Missions:** 3 (see §7).
**Businesses:** abarrotes (full loop) + taller (simplified loop).
**Minigames:** fishing, street race, cargo delivery.
**Systems:** data-driven missions, economy tick, era config, map registry,
versioned local save, HUD with active map.
**Art:** 1950s Kino/Hillo blockout with 3–4 period vehicles, period wardrobe,
signage, radio and paper-ledger UI.
**Quality:** headless autopilot for all 3 missions, economy tests, save tests,
Playwright E2E, offline assertion.

### VS acceptance criteria

1. New game starts in 1958 at the Kino junction; the three missions are
   playable in order with free roam between them.
2. Buying and running the abarrotes works end-to-end: purchase, supplier order,
   stock, price, one employee, daily sales, cash ledger.
3. The taller can be bought after mission 2 and produces daily income.
4. Fishing, one race and delivery are playable and reward cash.
5. Save/load survives a page reload with mission, economy and world state.
6. The game makes **zero network requests** after the initial local load.
7. No shipped string or asset references Claude, DevHack, Cali or CDMX
   (the MIT `LICENSE` and `docs/legacy/` are the only exceptions).
8. `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and the
   Playwright suite pass.
9. 60 fps target at 1080p on an M1-class laptop; graceful quality fallback.
10. All player copy is Spanish; code/docs/commits are English.

### Explicitly out of scope for VS

- Seasons 2–5 and missions 4–53.
- Casino, hotel, cinema, gas station, cantina as player-owned businesses.
- Boats, planes, swimming, fishing boats, multiplayer, online features.
- English voice acting, photo mode, weather system, full day/night cycle.
- Final high-detail art for every block; blockout + hero assets first.

## 6. Core loops

### 6.1 Mission loop

`briefing → travel → objective → complication → resolution → reward → free roam`

- Missions are data (`MissionDef`), not bespoke code.
- Failure is explicit and recoverable: retry from last checkpoint, not a reload.
- Rewards: cash, business unlock, vehicle unlock, story flag.

### 6.2 Business loop

`buy property → choose supplier → stock → set price → hire → open → daily tick → events`

- One in-game day = 8 real minutes of active play; menus pause the clock.
- Daily ledger shows revenue, costs, wages, incidents and net.
- Player can be robbed, inspected, struck or boycotted; security/reputation
  mitigates.
- Businesses are era-gated: 1958 has abarrotes, taller, cantina, gasolinera,
  cine, hotel and a clandestine game room; cybercafé/casino arrive later.

### 6.3 Free roam loop

- Discover landmarks (12 in Season 1).
- Side jobs: fishing, deliveries, races, lottery, photo tour.
- Buy properties, upgrade vehicles, manage staff.
- Police pursuit for crimes; pay-n-spray / bribes to clear heat.

### 6.4 Day/year loop

- Day ticks advance business ledgers and staff wages.
- Completing the year's mission advances the calendar to the next year.
- Season boundary swaps era layers, vehicle catalog, businesses and UI theme.

## 7. Vertical slice missions

### M1 · 1958 · “Llegada a Kino”

- **Premise:** Tomás and Rosa arrive with a truck, $800 and a lead on a failed
  grocery store.
- **Steps:** meet Don Chava at the Malecón → drive to the abarrotes → buy it →
  choose supplier and stock 20 units → deliver 6 crates to the fishing
  cooperative → return to Rosa.
- **Teaches:** drive, walk, interact, map, business purchase, stock, delivery.
- **Reward:** $120, fishing unlocked, free roam.
- **Fail:** truck destroyed (respawn + $50 fee); no hard timer.

### M2 · 1959 · “La mina”

- **Premise:** Tomás takes a hauling contract at Mina La Esperanza to pay for
  the taller.
- **Steps:** drive to Hillo Centro → meet El Colorado → load ore at the mine →
  deliver two loads to the rail station → help a trapped worker → escape the
  collapse → return to Kino.
- **Teaches:** longer routes, cargo, hazard, rescue interaction.
- **Reward:** $250, taller unlocked, mine deliveries unlocked.
- **Fail:** failed rescue timer (generous), vehicle destroyed.

### M3 · 1960 · “El puerto”

- **Premise:** Marisma hires Tomás for a night job at the new port; customs
  patrols are watching.
- **Steps:** meet Lupita at the cantina → go to the port at night → load three
  crates → escape a 2-star pursuit for 30 s → meet Marisma on the pier.
- **Teaches:** wanted system, night lighting, story choice.
- **Reward:** $400, cantina unlock, Season 1 hook.
- **Fail:** busted, time up, cargo destroyed.

## 8. World and map

- Region: 1,600 m × 1,600 m, coordinates −800..800 on x/z.
- Sea to the west, estuary and Isla Alcatraz backdrop to the northwest.
- Kino Viejo and Malecón on the coast; Kino Nuevo as a 1958 hamlet.
- Hillo Centro, mine and colonias inland to the east.
- Camino Viejo corridor with fields, cardón, ranches and a gas station.
- 12 landmarks in Season 1 (6 Kino, 4 Hillo, 2 corridor).
- Full coordinates, districts, roads and era layers in `world-map.md`.
- The modern port/industrial zone and large colonias are later-era layers.

## 9. Economy

- Shared framework for every business: property, level, stock, supplier, staff,
  price, reputation, security, events, daily ledger.
- VS businesses:
  - **Abarrotes Ortega:** 5 products, 1 supplier, 1 employee, demand sensitive
    to price/stock/reputation.
  - **Taller Ortega:** repair service, parts supplier, 1 mechanic, daily income,
    free player vehicle repairs.
- Season 1 full catalog: abarrotes, taller, cantina, gasolinera, cine, hotel,
  sala de juego.
- Detailed formulas, state and tests in `economy.md`.

## 10. Minigames

| Minigame | VS | Season 1 | Input |
|---|---|---|---|
| Fishing | Yes | Yes | Timing bar + reel tension |
| Street race | Yes | Yes | Checkpoint race, 3 rivals |
| Cargo delivery | Yes | Yes | Route + fragile cargo meter |
| Plaza lottery | No | Yes | Pick numbers, draw |
| Drift duel | No | Yes | Drift score in a marked lot |
| Clandestine casino | No | Yes | Card/dice table with bet limits |
| Photo tour | No | Yes | Frame landmark from a marked spot |

Minigames are self-contained scenes/overlays launched by missions or free roam;
they return a result object to `GameApp` and never mutate mission state directly.

## 11. Progression

- Cash is the universal resource; reputation and police heat are secondary.
- Mission rewards + business profit + minigames fund property purchases.
- Vehicle progression: starter pickup → 1950s sedan → tuned pickup → race car.
- No RPG skill tree in VS; upgrades are business levels and vehicle parts.
- Season 1 ends with the family owning the abarrotes, taller, cantina,
  gasolinera, cinema, hotel and game room, plus the 1969 stake.

## 12. Era and art direction

- **1958–1969:** adobe, wood, corrugated metal, hand-painted signs; dirt roads
  outside the plaza; 1940s–50s American cars, pickups, jeeps, pangas; cotton,
  guaraches, sombreros; paper/ledger UI; bolero/mambo/ranchera radio.
- Palette: adobe sand `#E8C9A0`, sea teal `#0E7C86`, sunset coral `#E4572E`,
  night navy `#101B2D`, brass `#C9A227`, paper `#F4E9D8`.
- Later eras add neon, chrome, concrete and digital UI. The 1958 layer never
  shows anachronistic objects.
- No GTA/Rockstar assets, logos, music or trade dress.

## 13. UI/UX and accessibility

- HUD zones: top-left date/money, top-right wanted, bottom-left minimap,
  bottom-right speed, center objective, context prompt near center-bottom.
- Paper-ledger business UI in 1958; tabs: Resumen, Inventario, Personal,
  Proveedor, Precios, Seguridad.
- Title: New Game, Continue, Settings, Credits/License. No online menu.
- Pause: Continue, Save, Settings, Quit to title.
- WCAG 2.1 AA contrast, 44 px targets, focus-visible rings, reduced-motion
  support, scalable UI, subtitles for all voice lines, color never the only cue.

## 14. Audio and voices

- Radio Kino 780: boleros, mambo, rancheras, local ads, news bulletins.
- Procedural Web Audio music/SFX with local CC0 samples where needed.
- Ambience: surf, gulls, diesel, mine whistle, mercado crowd.
- Voices: Tomás, Rosa, Don Chava, Lupita, Marisma, El Colorado, Sgt. Fierro,
  radio host. `es-MX` Web Speech preferred; pre-recorded MP3 fallback; silent
  no-op if neither exists.
- All spoken lines Spanish; subtitles follow the UI language.

## 15. Save, offline, privacy

- Single local save slot in VS; multi-slot later.
- Key `kino_vice_save_v1`; versioned schema; migrations tested.
- Autosave on mission pass, day tick, purchase, page hide.
- No account, no telemetry, no analytics, no cookies beyond local settings.
- No runtime network requests; Playwright asserts it.

## 16. Performance

- 60 fps at 1080p on M1 / Iris Xe; 30 fps floor on low-end.
- Draw calls < 350 in hero districts; static batching + instancing.
- District LOD; distant desert/sea low detail.
- Asset budget: keep `public/` under ~60 MB for VS; lazy-load voices.
- Quality governor already exists; extend to shadows, pixel ratio, draw distance.

## 17. Risks

| Risk | Mitigation |
|---|---|
| Scope creep beyond VS | `PLAN.md` gates; no new missions before VS exit |
| Mission director rewrite | Pure runner + data defs + autopilot tests first |
| 1950s art gap | Procedural blockout, CC0 textures, 3–4 hero vehicles |
| Map performance | Batching, LOD, draw-call budget, early profiling |
| Voice availability | MP3 fallback + silent no-op |
| Licensing | `LICENSE`, `ASSETS_LICENSE.md`, provenance per asset |
| Save corruption | Versioned schema, migrations, fallback + tests |

## 18. Open questions

1. Final legal/trademark check for the title “KINO VICE” (generic words, but
   confirm before public release).
2. Is Rosa playable in the open world in Season 1, or only in business/story
   scenes? Current decision: Tomás is the avatar; Rosa is co-lead and business
   UI; revisit after VS.
3. Exact 1950s vehicle roster and whether to model or procedurally sculpt.
4. Whether English UI ships in VS or after Season 1.
5. Remote repository host and license header format before the first push.
