# KINO VICE — Delivery Plan

> **Scope of this plan:** the 1958–1960 vertical slice (VS) and the path to
> Season 1 complete. The 53-mission saga is the long-term vision, not the
> current commitment.
> **Estimate basis:** one developer + AI agents, part-time (~15–20 h/week).
> **Last updated:** 2026-12-13.

## 1. Milestones at a glance

| Phase | Deliverable | Estimate | Exit gate |
|---|---|---|---|
| **0** | Repo, baseline, memory, SDD/TDD docs | 1–2 days | Docs merged; baseline recorded |
| **1** | Clean arcade: no Claude/Firebase/Cali/CDMX | 1–2 weeks | Green build; zero legacy strings |
| **2** | Core contracts: world, era, missions, economy, save | 2–3 weeks | Unit tests for all pure modules |
| **3** | Kino/Hillo blockout + drivable corridor | 2–3 weeks | Playable map, 60 fps target |
| **4** | 3 missions + 2 businesses + 3 minigames | 3–5 weeks | Autopilot + economy tests green |
| **5** | 1958 art, UI, audio, HUD polish | 4–6 weeks | E2E + visual evidence |
| **VS** | Vertical slice release | **~3–4 months** | All VS acceptance criteria |
| **S1** | Season 1 complete (12 missions, 7 businesses) | +6–9 months | Season 1 exit gate |

The VS is the first playable build of Season 1, not a throwaway prototype.

## 2. Phase 0 — Bootstrap (done)

- [x] Clone the MIT engine into `/Volumes/SSD1TB/gta hillo`.
- [x] Fresh local git repo, branch `feat/kino-vice-bootstrap`.
- [x] Archive legacy docs and Cali memory.
- [x] `npm install`.
- [x] Baseline: typecheck clean, 466 tests pass.
- [x] Write spec, plan, season bible, map, economy, test matrix, ADRs,
      `HANDOFF.md`, memory files.

**Exit gate:** a new AI session can read `HANDOFF.md` + `MEMORY.md` and know
exactly where we are. ✅

## 3. Phase 1 — Clean arcade

### Tasks

1. **Delete learning systems** (files listed in `HANDOFF.md` §5).
2. **Delete Firebase** and the Reto: code, deps, scripts, rules, tests, configs.
3. **Remove Cali/CDMX from the build:**
   - delete `caliMap.ts`, `cdmxMap.ts`, `mission5Layout.ts`,
     `caliLandmarks.ts`, `cdmxLandmarks.ts`, `mission5Bank.ts`;
   - keep reference copies under `docs/legacy/reference/` (not compiled);
   - remove Cali voices, ads, music and media that are not reused.
4. **Generalize contracts:**
   - `CaliMapConfig` → `WorldMapConfig`, `WorldId = 'kino'`;
   - `LandmarkId` → Kino/Hillo IDs;
   - `MissionId` → Season 1 IDs;
   - `DialogueSpeaker` → Kino characters;
   - `PlayerCarKind` → era fleet starter set;
   - remove `bonus_cdmx_angel` everywhere.
5. **Rename metadata:** `package.json`, `index.html`, `README.md`,
   `AGENTS.md`, `DESIGN.md`, `CONTRIBUTING.md`, storage keys.
6. **Keep the engine green** after each deletion.

### Exit gate

- `npm run typecheck && npm run lint && npm test && npm run build` green.
- `grep -ri "claude\|devhack\|cali\|cdmx\|firebase"` returns only `LICENSE`,
  `docs/legacy/`, and approved attribution.
- Game still boots (placeholder Kino map may be empty at this point).

## 4. Phase 2 — Core contracts and pure runtimes

Build the foundations before content.

### 4.1 World contract

- `src/types/world.ts`: `WorldMapConfig`, `DistrictDef`, `WaterBody`,
  `EraLayerDef`, `LandmarkDef`, `RoadSegment`.
- `src/config/maps/kino.ts`: even a minimal valid map (roads, spawn, 1 landmark)
  to keep the game bootable.
- `validateWorldMap(map)` test helper: unique IDs, colliders inside bounds,
  spawn on walkable ground, roads connected, waypoints reachable.

### 4.2 Era config

- `src/config/eras/1958.ts`, `EraConfig`, era registry.
- `getActiveEra(year)`, `isBusinessAvailable(kind, era)`,
  `isVehicleAvailable(kind, era)`.
- Tests: 1958 excludes cybercafé/casino; 1990 includes them.

### 4.3 Mission runtime

- `src/missions/runner.ts` pure state machine.
- `src/missions/objectives.ts` evaluators (`goto`, `interact`, `deliver`,
  `escape`, `race`, `minigame`).
- `src/missions/defs/season-1/m1958-llegada.ts` as the first def.
- Tests: state transitions, checkpoint/retry, fail conditions, reward once,
  idempotent ticks, serialization.

### 4.4 Economy runtime

- `src/economy/types.ts`, `runtime.ts`, `catalog/abarrotes.ts`,
  `catalog/taller.ts`.
- Tests: buy, stock, price, hire, supplier switch, daily tick, robbery event,
  30-day determinism, no negative/NaN cash.

### 4.5 Save

- `src/save/schema.ts` (`SaveGameV1`), `storage.ts`, `migrations.ts`.
- Tests: round-trip, corrupt JSON, missing keys, version migration, quota error
  fallback.

### 4.6 Composition

- Rewrite `GameApp` wiring: input → world → mission runner → economy → HUD →
  renderer; no learning/Firebase.
- Replace `MissionDirector` consumers with the new runner.
- HUD/minimap receive the active `WorldMapConfig` explicitly.

### Exit gate

- Pure modules have ≥ 90% line coverage (target, not gate).
- Game boots on a minimal Kino map with a placeholder cube city.
- One debug mission completes headless.

## 5. Phase 3 — Map blockout

### Tasks

1. **Terrain:** heightfield for Kino coast, Hillo hills, mine, corridor;
   sea/estuary water planes; beach and dirt roads.
2. **Kino Viejo:** plaza, church, mercado, abarrotes, cantina, taller, cinema,
   hotel shell, streets, malecón, pier, fishing cooperative.
3. **Hillo:** plaza, palacio municipal, church, mercado, cantina, rail station,
   mine office, workers' colonia.
4. **Mina La Esperanza:** headframe, ore loader, shafts, tailings, camp.
5. **Corridor:** Camino Viejo, fields, cardón, ranch, gas station, arroyo
   bridge.
6. **Backdrop:** Kino Nuevo hamlet, estuary/mangroves, Isla Alcatraz silhouette,
   desert edge.
7. **Collision + traffic:** colliders for every solid, 2 traffic routes per town,
   police spawns, parked period vehicles.
8. **Minimap + GPS:** road graph wired, districts labelled.

### Exit gate

- Drive from Kino to Hillo and back without leaving the map or falling through.
- All 12 landmarks discoverable.
- Draw calls and frame time within budget on the target laptop.
- Blockout screenshot set in `docs/kino-vice/evidence/blockout/`.

## 6. Phase 4 — Vertical slice content

### 6.1 Missions

- M1 “Llegada a Kino” (tutorial + abarrotes purchase).
- M2 “La mina” (Hillo, cargo, rescue, taller unlock).
- M3 “El puerto” (night, customs chase, Marisma).
- Autopilot integration test per mission with 8 seeds.
- Checkpoint/retry and fail flows.

### 6.2 Businesses

- Abarrotes full loop with UI.
- Taller simplified loop with UI.
- Daily tick wired to in-game clock; ledger visible.
- One employee per business; hire/fire; wage.
- Supplier order and price controls.

### 6.3 Minigames

- Fishing at the pier (timing + reel).
- Street race (3 rivals, checkpoints, bet).
- Cargo delivery (fragile meter, tip).
- Each returns a typed result and pays cash.

### 6.4 Free roam

- Landmark discovery.
- Side job markers.
- Police pursuit + bribe/pay-n-spray equivalent (taller).
- Vehicle enter/exit, garage/parking.

### Exit gate

- A human can play 1958→1960 start to finish without a debug console.
- All three missions beatable by autopilot.
- Economy tests green.
- E2E: new game → M1 → business → save/reload.

## 7. Phase 5 — 1958 presentation

### Tasks

1. **Vehicles:** 3–4 period vehicles (pickup, sedan, jeep, race car), period
   colors, plates, engine audio.
2. **Characters:** Tomás, Rosa, Don Chava, Lupita, Marisma, El Colorado, Sgt.
   Fierro; period wardrobe; reuse rigs where possible.
3. **Buildings:** hero facades for abarrotes, cantina, taller, church, mercado,
   hotel, mine office; hand-painted signs in Spanish.
4. **Props:** crates, nets, ice house, gas pumps, carts, benches, street lamps,
   power lines, dust, gulls.
5. **UI:** paper ledger, stamps, rotary phone, analog speedometer, 1958 title
   screen, wanted stars, mission cards.
6. **Audio:** Radio Kino 780 playlist/ads, SFX pass, voice lines for 3 missions.
7. **Lighting:** noon haze, sunset, night incandescent; no neon default.
8. **Polish:** camera, handling, collision feel, prompts, subtitles, settings.

### Exit gate

- Visual evidence per mission and district.
- Accessibility pass (contrast, focus, reduced motion).
- 60 fps target; quality fallback verified.
- No anachronisms in the 1958 layer.

## 8. Vertical slice release checklist

- [ ] All VS acceptance criteria in `spec.md` §5.
- [ ] Typecheck, lint, unit/integration, build, Playwright green.
- [ ] Offline network assertion green.
- [ ] Save/reload, corrupt save fallback.
- [ ] Credits + MIT license + asset provenance.
- [ ] `README.md` updated with screenshots and controls.
- [ ] Tag `v0.1.0-vs` on the feature branch after merge.

## 9. Path to Season 1 complete

After VS exit, expand in this order:

1. **Missions 4–6:** carretera, sequía, casa de juego.
2. **Businesses 3–5:** cantina, gasolinera, sala de juego.
3. **Minigames 4–6:** lotería, drift, casino.
4. **Missions 7–9:** huelga, cine, hotel.
5. **Missions 10–12:** marina, incendio, elección, golpe.
6. **Businesses 6–7:** cine, hotel.
7. **Season transition:** 1969→1970 era swap, family aging, T2 hook.

Season 1 exit gate: 12 missions, 7 businesses, 6 minigames, full 1958 map,
save migration, 8-seed autopilot for every mission, E2E for the critical path.

## 10. Post-Season 1 roadmap

| Season | Main additions | Estimate |
|---|---|---|
| 2 (1970s) | Fields/agro, industrial zone, discoteca, marisquería, motel | 6–9 months |
| 3 (1980s) | Tourism, marina, videoclub, arcade, debt crisis | 6–9 months |
| 4 (1990s) | Cybercafé, casino, NAFTA, Hillo expansion | 6–9 months |
| 5 (2000s) | Hotel/casino empire, development, finale | 6–9 months |

These are directional, not committed. Re-estimate after VS.

## 11. Work allocation with AI agents

Parallelizable:

- Pure modules + tests (missions, economy, save, era).
- Map data and validation.
- Procedural props/vehicles.
- Locale copy drafts (human review required).
- Documentation and test matrix.

Not parallelizable safely:

- `GameApp`/renderer wiring (single owner).
- Mission autopilot debugging.
- Art direction and final composition.
- Save schema changes (serialize decisions).

Rule: one agent owns `src/types/` and `src/game/` at a time; other agents work
in isolated modules with tests.

## 12. Risks and buffers

- Add 25% buffer to every phase.
- Freeze scope at VS exit criteria; new ideas go to `docs/kino-vice/backlog.md`.
- If the mission rewrite slips > 2 weeks, cut the taller loop to a stub before
  cutting missions.
- If map performance misses budget, cut backdrop detail, not hero districts.
- If 1950s art blocks, ship blockout with period UI/vehicles first; art can
  land after the VS is playable.
