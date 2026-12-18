# Test Matrix — KINO VICE

> TDD plan for the vertical slice. Every row becomes a failing test before the
> implementation. Status values: `legacy` (exists but Cali-specific),
> `planned` (to write), `done` (green), `n/a`.

## 1. Rules

- One behaviour per test; names describe player-visible or contract behaviour.
- Pure modules are tested in Node with no DOM/WebGL.
- Deterministic seeds for anything random.
- No test may depend on another test's state or on wall-clock time.
- A deleted feature deletes its tests in the same commit.
- E2E runs against a live dev server on port 4173 with Chromium/SwiftShader.

## 2. Map and world — `MAP`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| MAP-001 | All map IDs are unique | unit | `tests/unit/config/worldMap.test.ts` | planned |
| MAP-002 | All landmarks/POIs are inside world bounds | unit | same | planned |
| MAP-003 | Colliders are inside bounds and clear the player spawn | unit | same | planned |
| MAP-004 | Spawns are on walkable ground, not water/collider | unit | same | planned |
| MAP-005 | Road graph connects Kino ↔ Hillo ↔ mine ↔ port | unit | `tests/unit/config/roadGraph.test.ts` | legacy |
| MAP-006 | Every GPS target is reachable from player start | integration | `tests/integration/navigation.test.ts` | planned |
| MAP-007 | District lookup covers every land point | unit | `tests/unit/config/districts.test.ts` | planned |
| MAP-008 | 1958 layer exposes no later-era object | unit | `tests/unit/world/eraLayers.test.ts` | planned |
| MAP-009 | Traffic routes are valid loops/turnarounds | unit | `tests/unit/simulation/trafficRoutes.test.ts` | planned |
| MAP-010 | Minimap uses the active map, not a global | unit | `tests/unit/ui/minimap.test.ts` | legacy |

## 3. Era — `ERA`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| ERA-001 | `getActiveEra(1958)` returns the 1958 config | unit | `tests/unit/config/era.test.ts` | planned |
| ERA-002 | 1958 business list excludes cybercafé/casino | unit | same | planned |
| ERA-003 | 1990 business list includes cybercafé/casino | unit | same | planned |
| ERA-004 | 1958 vehicle list excludes modern cars | unit | same | planned |
| ERA-005 | Era boundary year switches layers exactly once | unit | same | planned |
| ERA-006 | Save/load restores the active era | integration | `tests/integration/saveLoad.test.ts` | planned |

## 4. Missions — `MIS`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| MIS-001 | Runner starts idle and enters briefing on start | unit | `tests/unit/missions/runner.test.ts` | planned |
| MIS-002 | Briefing → active only on confirm | unit | same | planned |
| MIS-003 | `goto` step completes inside radius, not outside | unit | same | planned |
| MIS-004 | `interact` requires prompt + range | unit | same | planned |
| MIS-005 | `deliver` requires pickup then dropoff in order | unit | same | planned |
| MIS-006 | `escape` completes after N seconds out of pursuit | unit | same | planned |
| MIS-007 | `race` completes on checkpoint count/laps | unit | same | planned |
| MIS-008 | `minigame` result passes/fails the step | unit | same | planned |
| MIS-009 | Fail condition ends mission once, no duplicate events | unit | same | planned |
| MIS-010 | Checkpoint retry restores the last step state | unit | same | planned |
| MIS-011 | Reward is granted exactly once | unit | same | planned |
| MIS-012 | Serialization round-trips the runner state | unit | same | planned |
| MIS-013 | M1 is beatable by autopilot with 8 seeds | integration | `tests/integration/missionAutopilot.test.ts` | legacy (Cali) |
| MIS-014 | M2 is beatable by autopilot with 8 seeds | integration | same | legacy (Cali) |
| MIS-015 | M3 is beatable by autopilot with 8 seeds | integration | same | legacy (Cali) |
| MIS-016 | Every mission def references existing POIs | unit | `tests/unit/missions/defs.test.ts` | planned |
| MIS-017 | Every mission year is unique and ordered | unit | same | planned |
| MIS-018 | Mission dialogue keys exist in the locale | unit | `tests/unit/config/localeKeys.test.ts` | planned |

## 5. Economy — `ECO`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| ECO-001 | Buying a business deducts cash and sets owned | unit | `tests/unit/economy/runtime.test.ts` | planned |
| ECO-002 | Buying with insufficient cash fails and mutates nothing | unit | same | planned |
| ECO-003 | Buying twice fails | unit | same | planned |
| ECO-004 | Stock order deducts cash and schedules delivery | unit | same | planned |
| ECO-005 | Delivery arrives on `arrivesDay`, not before | unit | same | planned |
| ECO-006 | Sales are capped by stock; stock never negative | unit | same | planned |
| ECO-007 | Price clamps to 0.75..1.50 | unit | same | planned |
| ECO-008 | Price affects demand monotonically | unit | same | planned |
| ECO-009 | Hire respects slots; fire removes staff | unit | same | planned |
| ECO-010 | Daily tick balances revenue/cogs/wages/security/profit | unit | same | planned |
| ECO-011 | Reputation rises with service, falls with stockouts | unit | same | planned |
| ECO-012 | Robbery event reduces cash/stock once | unit | same | planned |
| ECO-013 | 30-day simulation is deterministic for a seed | unit | `tests/unit/economy/determinism.test.ts` | planned |
| ECO-014 | 365-day fuzz has no NaN/Infinity/negative cash | unit | same | planned |
| ECO-015 | Era gating blocks later businesses in 1958 | unit | `tests/unit/economy/catalog.test.ts` | planned |
| ECO-016 | Ledger ring buffer keeps newest entries | unit | `tests/unit/economy/ledger.test.ts` | planned |
| ECO-017 | Economy state round-trips through JSON | unit | `tests/unit/economy/serialization.test.ts` | planned |
| ECO-018 | M1 business flow: buy → order → tick → profit | integration | `tests/integration/economyFlow.test.ts` | planned |
| ECO-019 | Save/load mid-day continues the tick correctly | integration | `tests/integration/saveLoad.test.ts` | planned |

## 6. Save — `SAV`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| SAV-001 | Fresh state serializes with version 1 | unit | `tests/unit/save/schema.test.ts` | planned |
| SAV-002 | Round-trip preserves economy/missions/world | unit | same | planned |
| SAV-003 | Missing key returns a fresh game | unit | `tests/unit/save/storage.test.ts` | planned |
| SAV-004 | Corrupt JSON returns a fresh game, never throws | unit | same | planned |
| SAV-005 | Quota/blocked storage falls back to memory | unit | same | planned |
| SAV-006 | v0→v1 migration is idempotent | unit | `tests/unit/save/migrations.test.ts` | planned |
| SAV-007 | Save survives page reload in a real browser | e2e | `tests/e2e/save-reload.spec.mjs` | planned |
| SAV-008 | Autosave fires on mission pass and purchase | integration | `tests/integration/autosave.test.ts` | planned |

## 7. Simulation — `SIM`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| SIM-001 | Vehicle accelerates/brakes within expected bounds | unit | `tests/unit/simulation/physics.test.ts` | legacy |
| SIM-002 | AABB collision blocks movement and resolves penetration | unit | `tests/unit/simulation/physics.test.ts` | legacy |
| SIM-003 | Enter/exit vehicle toggles player mode | unit | `tests/unit/simulation/gameWorld.test.ts` | legacy |
| SIM-004 | Police pursuit raises/loses wanted level | unit | `tests/unit/simulation/police.test.ts` | legacy |
| SIM-005 | Day/night setter changes mission time of day | unit | `tests/unit/simulation/gameWorld.test.ts` | legacy |
| SIM-006 | Fixed step is deterministic for identical input | unit | `tests/unit/simulation/determinism.test.ts` | planned |

## 8. UI and accessibility — `UI` / `A11Y`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| UI-001 | HUD shows cash, date, wanted, objective, minimap | unit | `tests/unit/ui/hud.test.ts` | legacy |
| UI-002 | Business ledger shows revenue/costs/profit | unit | `tests/unit/ui/businessUi.test.ts` | planned |
| UI-003 | Business UI error states (no cash/stock/supplier) | unit | same | planned |
| UI-004 | Title/pause menus expose New/Continue/Save | e2e | `tests/e2e/boot.spec.mjs` | legacy |
| A11Y-001 | Contrast ≥ 4.5:1 for text tokens | unit | `tests/unit/ui/contrast.test.ts` | planned |
| A11Y-002 | Focus-visible rings on all controls | e2e | `tests/e2e/a11y.spec.mjs` | planned |
| A11Y-003 | `prefers-reduced-motion` disables pulses | unit | `tests/unit/ui/motion.test.ts` | planned |
| A11Y-004 | Subtitles exist for every voice line | unit | `tests/unit/config/localeKeys.test.ts` | planned |

## 9. End-to-end — `E2E`

| ID | Flow | File | Status |
|---|---|---|---|
| E2E-001 | Boot → title → new game → 1958 spawn | `tests/e2e/boot.spec.mjs` | legacy (Cali) |
| E2E-002 | M1 complete: meet Chava → buy abarrotes → stock → deliver | `tests/e2e/mission-1.spec.mjs` | planned |
| E2E-003 | Buy abarrotes, order stock, tick a day, see profit | `tests/e2e/business.spec.mjs` | planned |
| E2E-004 | Fishing minigame returns a catch and pays cash | `tests/e2e/fishing.spec.mjs` | planned |
| E2E-005 | Save → reload → continue with same cash/mission | `tests/e2e/save-reload.spec.mjs` | planned |
| E2E-006 | Zero network requests after load | `tests/e2e/offline.spec.mjs` | planned |
| E2E-007 | No console errors / WebGL context loss on boot | `tests/e2e/boot.spec.mjs` | legacy |

## 10. Offline and content hygiene — `OFF`

| ID | Requirement | Level | File | Status |
|---|---|---|---|---|
| OFF-001 | No `fetch`/XHR to external origins at runtime | e2e | `tests/e2e/offline.spec.mjs` | planned |
| OFF-002 | No `firebase` import in `src/` | unit | `tests/unit/contentHygiene.test.ts` | planned |
| OFF-003 | No `claude`/`devhack` strings in shipped `src/`/`public/` | unit | same | planned |
| OFF-004 | No `cali`/`cdmx` strings in shipped content | unit | same | planned |
| OFF-005 | All player copy resolves through locale files | unit | `tests/unit/config/localeHygiene.test.ts` | planned |
| OFF-006 | `LICENSE` retains the original MIT notice | unit | `tests/unit/license.test.ts` | planned |

## 11. TDD sequence

### Phase 1 (clean arcade)

1. Write `OFF-002..006` and `MAP-001` against the current code; expect failures
   for legacy references.
2. Delete legacy modules and fix imports until green.
3. Delete legacy tests in the same commits.

### Phase 2 (contracts)

1. `MAP-001..010`, `ERA-001..006`.
2. `MIS-001..012`, `MIS-016..018`.
3. `ECO-001..017`.
4. `SAV-001..006`, `SAV-008`.
5. Keep the game bootable with a minimal map.

### Phase 3 (blockout)

1. `MAP-005..007`, `SIM-001..006`.
2. Navigation integration test.
3. Performance smoke (draw calls, frame budget) as a script, not a unit test.

### Phase 4 (content)

1. `MIS-013..015` (autopilot, 8 seeds each).
2. `ECO-018..019`.
3. `E2E-002..004`.

### Phase 5 (polish)

1. `E2E-005..007`, `A11Y-001..004`.
2. Screenshot evidence per mission/district.
3. Full offline audit.

## 12. Autopilot policy

- Each mission runs 8 seeds (`0..7`) through the real headless simulation.
- Pass criteria: mission state `passed`, no stuck state, no NaN position,
  completion within a generous time budget.
- A mission that only passes with one seed is flaky and blocks release.
- Autopilot code lives in `tests/helpers/autopilot.ts`, never in `src/`.

## 13. Coverage and quality gates

- Core pure modules (`missions`, `economy`, `save`, `config`): target ≥ 90%
  lines, ≥ 85% branches. Not a hard gate in VS, but a review signal.
- No skipped tests in the main suite without an issue link.
- No `test.only` committed.
- E2E retries: 0 locally; 1 in CI if added later.
- Flaky test budget: 0. Fix or delete; never “retry until green”.

## 14. Evidence

- `docs/kino-vice/evidence/blockout/` — district screenshots.
- `docs/kino-vice/evidence/missions/` — M1/M2/M3 completion screenshots.
- `docs/kino-vice/evidence/business/` — ledger, stock, supplier UI.
- `docs/kino-vice/evidence/e2e/` — Playwright traces/screenshots for VS.
- Each evidence file is referenced from the release checklist in `PLAN.md`.
