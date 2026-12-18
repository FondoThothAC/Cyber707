# Architecture — KINO VICE

> As-is inventory of the reused engine + the target architecture for KINO VICE.
> Update this file when a structural decision changes; record the reason in an ADR.

## 1. Engine as inherited (2026-12-13)

### 1.1 Stack

- TypeScript 5, strict mode.
- Vite 6, ES modules, no backend.
- Three.js 0.174 for rendering.
- Vitest for unit/integration tests.
- Playwright for live Chromium WebGL E2E.
- Web Audio API for procedural radio/SFX; Web Speech API for voices with
  MP3 fallback.
- `localStorage` for records and garage configuration.
- Firebase Firestore (legacy, to be deleted) for the online Reto leaderboard.

### 1.2 Verified baseline

- 59 files under `src/`, 45 test files, **466 tests passing**.
- `npm run typecheck` clean.
- `public/` is ~38 MB of local models, HDRIs, PBR textures, voices.
- The game boots as Cali/CDMX, not Kino.

### 1.3 Module reality

| Module | Responsibility | Coupling |
|---|---|---|
| `src/types/game.ts` | Single shared contract file: map, missions, snapshots, records | Pure types, but Cali/CDMX-specific unions |
| `src/config/caliMap.ts` | Cali map data + terrain + roads + colliders + mission waypoints | Imports Cali mission layout and DevHack billboards |
| `src/config/cdmxMap.ts` | CDMX bonus arena | Same contract, `id: 'cdmx'` |
| `src/simulation/gameWorld.ts` | Headless player, vehicles, pedestrians, police, race logic | Defaults to `CALI_MAP`; Cali-specific waypoint fields |
| `src/simulation/physics.ts` | Vehicle dynamics, AABB collision | Generic |
| `src/simulation/trafficAi.ts` | Traffic route following | Generic, map-fed |
| `src/missions/missionDirector.ts` | 1,711-line state machine for 5 Cali missions + free roam + records | Imports `CALI_MAP`, `CDMX_BONUS_WAYPOINTS`, Cali locale, mission 5 layout |
| `src/world/worldRenderer.ts` | Three.js scene, assets, HUD-adjacent visuals, map switching | Hardcoded `map.id === 'cdmx'` branches |
| `src/world/caliLandmarks.ts` | 6,907-line Cali world builder | Cali coordinates, Cali props |
| `src/world/cdmxLandmarks.ts` | 642-line CDMX world builder | CDMX coordinates |
| `src/game/gameApp.ts` | Runtime composition root | Imports Cali, CDMX, Firebase, learning, Claude cards |
| `src/ui/hudController.ts` | HUD, title, pause, mission cards | Imports `CALI_MAP` for landmark totals |
| `src/ui/minimapRenderer.ts` | 2D GPS minimap | Defaults to `CALI_MAP` |
| `src/audio/*` | Procedural music/SFX + voices | Cali radio copy, Claude lines |
| `src/services/*` | Firestore leaderboard adapter | Legacy, delete |

### 1.4 Contracts that block Kino

1. `CaliMapConfig` (name and `id?: 'cali' | 'cdmx'`).
2. `LandmarkId` union of 10 Cali/CDMX landmarks.
3. `MissionId` union of 6 Cali missions + free roam + CDMX bonus.
4. `MissionWaypointsConfig` with fields `mission1Pickup`, `mission2Summit`, etc.
5. `DialogueSpeaker = 'valeria' | 'mateo' | 'cdmx_contact' | 'radio' | 'system'`.
6. `PlayerCarKind` union of modern Colombian vehicles.
7. `missionDirector` hardcodes Cali waypoints and mission flows.
8. `worldRenderer` hardcodes two world builders and map checks.
9. `hudController` and `minimapRenderer` default to `CALI_MAP`.
10. `STORAGE_KEY = 'gta_cali_records_v1'` and Cali record shape.

## 2. Target architecture

### 2.1 Principles

- **Headless core:** simulation, missions and economy never import `three` or
  DOM. They consume plain data and return snapshots/commands.
- **Data-driven content:** maps, missions, businesses, era layers, dialogue and
  minigames are data + a generic runtime, not one-off code.
- **One active era, layered world:** one terrain, many era-tagged object groups.
- **Composition root only:** `GameApp` wires modules; no feature imports another
  feature's internals.
- **Offline by construction:** no network client, no remote config, no CDN.

### 2.2 Target module map

```
src/
  types/                 shared contracts (world, missions, economy, save)
  config/
    maps/                kino.ts, districts.ts, landmarks.ts, roads.ts
    eras/                1958.ts, 1970.ts, ...
    locale*.ts           player copy (ES first)
    gameBalance.ts       economy/mission tuning
  simulation/            GameWorld, physics, trafficAi, policeAi
  missions/
    runner.ts            generic MissionRunner (pure)
    defs/                season-1/*.ts (MissionDef data)
    objectives.ts        objective evaluators
  economy/
    types.ts             BusinessDef, BusinessState, LedgerEntry
    runtime.ts           purchase, stock, staff, supplier, price, tick
    catalog/             season-1 businesses (data)
  minigames/
    fishing/ race/ delivery/ lottery/ drift/ casino/ photo/
  save/
    schema.ts            SaveGameV1 + version registry
    migrations.ts
    storage.ts           localStorage adapter + in-memory fallback
  world/
    renderer.ts          generic renderer
    builders/            kinoViejo.ts, malecon.ts, hilloCentro.ts, mina.ts, corridor.ts
    vehicles/            era fleets
    people/              wardrobe/roles
  audio/                 stations, SFX, voices
  ui/                    hud, minimap, business UI, minigame UI
  game/                  GameApp, InputManager, qualityGovernor
```

### 2.3 Runtime data flow

```
InputManager
    │ InputState
    ▼
GameApp ──► GameWorld (fixed step) ──► WorldSnapshot
    │                                   │
    ├──► MissionRunner(def, state, snapshot) ──► MissionSnapshot + commands
    ├──► EconomyRuntime (on day change)     ──► EconomyState + ledger
    ├──► SaveService (on checkpoint/exit)   ──► localStorage
    ├──► HudController(snapshot, mission, economy, map)
    └──► WorldRenderer(snapshot, mission, era, map)
```

Rules:

- `GameWorld` never knows about missions or businesses.
- `MissionRunner` never mutates the world; it returns commands that `GameApp`
  applies (spawn, teleport, set wanted, start minigame, grant reward).
- `EconomyRuntime` is pure: `tick(state, day, rng) -> { state, ledger }`.
- `WorldRenderer` is read-only over snapshots.

### 2.4 World contract

Rename `CaliMapConfig` → `WorldMapConfig`:

```ts
export type WorldId = 'kino'; // one seamless region; districts inside

export interface WorldMapConfig {
  readonly id: WorldId;
  readonly worldHalfSize: number;          // 800 → -800..800
  readonly districts: readonly DistrictDef[];
  readonly landmarks: readonly LandmarkDef[];
  readonly roads: readonly RoadSegment[];
  readonly buildingColliders: readonly AabbCollider[];
  readonly propColliders?: readonly AabbCollider[];
  readonly water: readonly WaterBody[];    // sea, estuary, arroyo
  readonly playerStart: SpawnPose;
  readonly playerCarSpawn: SpawnPose;
  readonly trafficRoutes: readonly TrafficRoute[];
  readonly parkedVehicles?: readonly ParkedVehicleDef[];
  readonly policeSpawns: readonly SpawnPose[];
  readonly getTerrainElevation?: (x: number, z: number) => number;
  readonly getDistrictAt?: (x: number, z: number) => string;
  readonly eraLayers: readonly EraLayerDef[];
}
```

Mission-specific waypoints move out of the map into `MissionDef` steps, keyed by
stable IDs. The map keeps only shared, reusable POIs (landmarks, businesses,
garages, safehouses).

`LandmarkId` becomes a string literal union generated from
`src/config/maps/landmarks.ts`. `PlayerCarKind` becomes an era-aware vehicle
catalog (`'sedan_1950' | 'pickup_1950' | ...`), with `eraFrom` on each kind.

### 2.5 Era layers

```ts
export interface EraConfig {
  readonly id: '1958' | '1970' | '1980' | '1990' | '2000';
  readonly label: string;
  readonly yearStart: number;
  readonly yearEnd: number;
  readonly businessKinds: readonly BusinessKind[];
  readonly vehicleKinds: readonly PlayerCarKind[];
  readonly radioStationIds: readonly RadioStationId[];
  readonly uiTheme: 'paper' | 'neon' | 'chrome';
}

export interface EraLayerDef {
  readonly id: string;
  readonly eraFrom: EraId;
  readonly eraTo?: EraId;       // omitted = still present
  readonly builder: WorldLayerBuilder;
}
```

Renderer mounts all layer groups once and toggles visibility by active era. A
building replaced in 1970 has two meshes: `eraTo: '1958'` and `eraFrom: '1970'`.
No world rebuild on season change; no five copies of the terrain.

### 2.6 Mission runtime

```ts
export interface MissionDef {
  readonly id: MissionId;
  readonly year: number;
  readonly era: EraId;
  readonly titleKey: string;
  readonly briefingKey: string;
  readonly start: MissionStartDef;
  readonly steps: readonly MissionStepDef[];
  readonly rewards: MissionRewards;
  readonly fail: readonly FailCondition[];
}

export type MissionStepDef =
  | { kind: 'dialogue'; lineId: string }
  | { kind: 'goto'; poiId: string; radius: number; onFoot?: boolean }
  | { kind: 'interact'; targetId: string; promptKey: string }
  | { kind: 'deliver'; pickupPoiId: string; dropoffPoiId: string; cargoId: string }
  | { kind: 'race'; routeId: string; laps: number; rivalIds: readonly string[] }
  | { kind: 'escape'; stars: WantedLevel; seconds: number }
  | { kind: 'minigame'; game: MinigameId; config: MinigameConfig }
  | { kind: 'wait'; seconds: number };
```

`MissionRunner` is a pure state machine with explicit states
`idle → briefing → active(stepIndex) → passed | failed`. It emits
`MissionSnapshot` for HUD/renderer and `MissionCommand[]` for `GameApp`.
Mission defs live in `src/missions/defs/season-1/` and contain no Three.js.

### 2.7 Economy runtime

```ts
export interface EconomyState {
  readonly cash: number;
  readonly day: number;                 // in-game days since 1958-01-01
  readonly businesses: readonly BusinessState[];
  readonly properties: readonly PropertyState[];
  readonly ledger: readonly LedgerEntry[];
}

export interface BusinessState {
  readonly id: BusinessId;
  readonly defId: BusinessDefId;
  readonly owned: boolean;
  readonly level: number;
  readonly stock: Readonly<Record<ProductId, number>>;
  readonly priceMultiplier: number;
  readonly staff: readonly StaffState[];
  readonly supplierId: SupplierId | null;
  readonly reputation: number;
  readonly lastTickDay: number;
}
```

`EconomyRuntime.tick` is deterministic given `(state, day, rng)`, so 30-day
simulations are unit-testable. Purchases, stock orders, hires, price changes and
supplier contracts are command functions that return a new state + ledger entry.

### 2.8 Save schema

```ts
export interface SaveGameV1 {
  readonly version: 1;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly profile: { readonly name: string; readonly language: 'es' };
  readonly clock: { readonly year: number; readonly day: number };
  readonly economy: EconomyState;
  readonly missions: MissionProgressState;
  readonly world: WorldProgressState;   // owned properties, unlocked POIs, garage
  readonly settings: SettingsState;
}
```

- Key: `kino_vice_save_v1`.
- Migration registry: `migrations[fromVersion] -> SaveGame(nextVersion)`.
- Corrupt/missing save falls back to a fresh state; never throws at boot.
- Autosave on mission pass, business day tick, purchase, and page hide.

### 2.9 Rendering budget

- Target 60 fps at 1080p on Apple M1 / integrated Intel Iris Xe.
- Draw calls: < 350 in Kino Viejo, < 250 in Hillo Centro.
- Static geometry batched; repeated props instanced.
- District LOD: hero districts full detail; corridor/mine medium; desert edges
  low detail; sea/estuary billboards and simple water.
- Textures: reuse existing 1K PBR sets; add only CC0/MIT sets.
- No post-processing stack until the blockout is playable.

## 3. Migration table

| Area | Action | Notes |
|---|---|---|
| `src/simulation/physics.ts` | Keep | Generic already |
| `src/simulation/trafficAi.ts` | Keep | Map-fed |
| `src/simulation/gameWorld.ts` | Refactor | Generalize map type + race/waypoint hooks |
| `src/missions/missionDirector.ts` | Replace | New runner + defs; port tests |
| `src/config/caliMap.ts` | Replace | New `maps/kino.ts` + districts |
| `src/config/cdmxMap.ts` | Delete | Reference only |
| `src/config/mission5Layout.ts` | Delete | Rebuild heist content later |
| `src/config/roadGraph.ts` | Keep | Feed Kino road graph |
| `src/world/worldRenderer.ts` | Refactor | Builder registry, no map branches |
| `src/world/caliLandmarks.ts` | Archive/delete | Not in build |
| `src/world/cdmxLandmarks.ts` | Archive/delete | Pattern reference |
| `src/world/vehicleMeshes.ts` | Extend | Add 1950s fleet |
| `src/world/calenoPeople.ts` | Refactor | Sonora roles/wardrobe |
| `src/audio/audioEngine.ts` | Refactor | Era stations + ads |
| `src/audio/voiceEngine.ts` | Refactor | New voices, no Claude lines |
| `src/game/gameApp.ts` | Rewrite | Clean composition root |
| `src/ui/hudController.ts` | Rewrite | Era UI + active map |
| `src/ui/minimapRenderer.ts` | Keep/refactor | Active map |
| `src/types/game.ts` | Refactor | Generalize + economy types |
| `src/config/locale*.ts` | Rewrite | Kino/Sonora Spanish |
| Firebase/learning files | Delete | See HANDOFF task queue |
| Tests | Rewrite/delete | Keep physics/traffic/map engine tests |

## 4. Testing architecture

- **Unit:** pure functions and state machines (map validation, mission runner,
  economy tick, save migration, era gating, business purchase/stock/price).
- **Integration:** headless autopilot for each mission, 30-day economy
  simulation, save/load round-trip, route/GPS validation.
- **E2E:** real Chromium + WebGL; boot, new game, mission 1 complete, business
  loop, one minigame, save/reload, offline assertion.
- **Visual evidence:** screenshots per milestone in
  `docs/kino-vice/evidence/`.

Definition of done for every PR:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

plus the relevant Playwright spec and an updated memory log.
