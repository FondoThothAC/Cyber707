# ADR-003 — Data-driven missions with a pure runner

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The inherited `missionDirector.ts` is 1,711 lines for five Cali missions plus
free roam. It hardcodes waypoints, Cali map data, Cali dialogue and mission 5's
bank layout. KINO VICE needs 52 missions across five seasons, each with distinct
objectives, dialogue and rewards.

## Decision

Replace the director with:

1. **`MissionDef` data** in `src/missions/defs/season-1/*.ts`:
   steps (`dialogue`, `goto`, `interact`, `deliver`, `race`, `escape`,
   `minigame`, `wait`), start config, rewards, fail conditions.
2. **A pure `MissionRunner`** state machine:
   `idle → briefing → active(step) → passed | failed`.
   It consumes `WorldSnapshot` + events and returns `MissionSnapshot` +
   `MissionCommand[]`.
3. **`GameApp` applies commands** (spawn, teleport, wanted level, minigame,
   reward, time of day).
4. **POIs** (points of interest) are map data; missions reference stable IDs.

```ts
type MissionStepDef =
  | { kind: 'goto'; poiId: string; radius: number; onFoot?: boolean }
  | { kind: 'interact'; targetId: string; promptKey: string }
  | { kind: 'deliver'; pickupPoiId: string; dropoffPoiId: string; cargoId: string }
  | { kind: 'race'; routeId: string; laps: number }
  | { kind: 'escape'; stars: WantedLevel; seconds: number }
  | { kind: 'minigame'; game: MinigameId; config: MinigameConfig }
  | { kind: 'dialogue'; lineId: string }
  | { kind: 'wait'; seconds: number };
```

## Alternatives considered

1. **Extend the existing director.** Fastest for one mission, unmaintainable for
   52 and impossible to test in isolation.
2. **Scripting language (Lua/JSON logic).** Flexible but adds a runtime,
   tooling and security surface; overkill for a solo project.
3. **One class per mission.** Better than a monolith, but duplicates state
   transitions and checkpoint logic.

## Consequences

**Positive:** missions become content; unit tests cover transitions; autopilot
can drive any def; adding a mission is data + locale, not engine code; the
runner stays headless.

**Negative:** upfront investment (Phase 2) before the first mission is playable;
the runner must support enough step kinds without becoming a scripting language.

**Mitigation:** implement only the step kinds the vertical slice needs; add new
kinds with tests and an ADR when a real mission requires them.
