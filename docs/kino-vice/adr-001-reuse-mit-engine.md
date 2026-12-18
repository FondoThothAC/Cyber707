# ADR-001 — Reuse the MIT engine, replace the content

- **Status:** accepted
- **Date:** 2026-12-13

## Context

We need a new open-world game set in Bahía de Kino/Hillo. Building physics,
traffic, police pursuit, third-person camera, asset loading, audio and the HUD
from scratch would take months before the first playable minute. The existing
`gta-cali-learn-claude` engine is MIT-licensed, mature (466 tests), and already
solves those problems. Its content (Cali, CDMX, Claude lessons, Firebase Reto)
is unrelated to KINO VICE.

## Decision

Fork the engine into a new local repository and keep the engine systems:

- `src/simulation/` (physics, traffic, police, world state)
- `src/world/` rendering pipeline, asset loader, PBR/scene setup
- `src/audio/` procedural audio and voice plumbing
- `src/ui/` HUD/minimap primitives
- `src/game/` loop, input, quality governor
- the Vitest/Playwright test infrastructure

Replace all game content: maps, missions, locales, vehicles, characters, radio,
UI copy and story. Delete the learning and Firebase layers. Preserve the MIT
license and the original copyright notice, and credit the engine lineage in the
README and `LICENSE`. Remove in-game Claude/DevHack promotion and links.

## Consequences

**Positive:** we start from a working 3D game; the risk shifts from “can we
render/drive?” to “is the content good?”; existing tests protect the engine.

**Negative:** Cali/CDMX assumptions are spread across types, maps, missions,
renderer and HUD; Phase 1 must remove them carefully. The 1950s art still has to
be built from scratch.

**Neutral:** the repository has no upstream history (fresh `git init`); the
original project is credited by URL and license, not by git ancestry.

## Compliance

- `LICENSE` keeps “Copyright (c) 2026 DevHack” and adds the KINO VICE line.
- `README.md` has a short “Lineage & license” section.
- No Claude/DevHack logos, ads, course links or leaderboards ship in the game.
