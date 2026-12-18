# ADR-005 — One seamless region with a map registry

- **Status:** accepted
- **Date:** 2026-12-13

## Context

Kino and Hillo are a few kilometers apart. The player must drive between them
without a loading screen; missions cross the corridor; the story treats the two
towns as one labor market. The inherited engine supports two separate maps
(`cali`, `cdmx`) selected by a hardcoded `map.id` check.

## Decision

- **One `WorldMapConfig`** for the whole region (`id: 'kino'`), 1.6 km × 1.6 km,
  with districts inside.
- **A map registry** (`src/config/maps/index.ts`) so future regions can be added
  without touching the renderer.
- **World builders by district** (`kinoViejo`, `malecon`, `hilloCentro`,
  `mina`, `corridor`, `puerto`, `backdrop`) registered in the renderer.
- **No hardcoded map checks** in `GameApp`, `WorldRenderer`, `HudController` or
  `MinimapRenderer`; they receive the active map explicitly.
- **Mission waypoints move to `MissionDef`**, not the map contract.

## Alternatives considered

1. **Two maps with a loading screen.** Easier to optimize, but breaks the
   seamless drive and doubles transition logic.
2. **Infinite procedural world.** Overkill; the story needs authored places.
3. **Keep `CaliMapConfig` and add `id: 'kino'`.** Fastest but perpetuates the
   Cali-shaped contract (`mission1Pickup`, etc.) and blocks 52 missions.

## Consequences

**Positive:** seamless driving, one coordinate system, one minimap/GPS, one save
format; districts can be optimized independently; future Hillo expansion is data.

**Negative:** a 1.6 km map needs LOD, batching and a draw-call budget; the world
builder must not load every district at full detail.

**Mitigation:** hero/medium/low detail tiers, static batching, instancing,
district culling, and performance tests from the blockout phase.
