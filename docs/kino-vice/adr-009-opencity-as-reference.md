# ADR-009 · OpenCity as a feature reference, not a new base

- **Status:** accepted
- **Date:** 2026-12-18

## Context

The 2026-12-18 directive asked to take OpenCity's architecture (Three.js,
driving, weapons, 5-star police AI, day/night cycle, procedural audio) as the
project base. KINO VICE already runs on a MIT-licensed Three.js engine that has
all of those systems, plus the 1:1 Bahía de Kino map, the mission runner,
economy, save schema, 196 unit/integration tests and Playwright E2E. OpenCity is
a no-build vanilla-JS hobby project with its own city and no Kino content.

## Decision

Keep the KINO VICE engine. Adopt OpenCity's best ideas where they add value:

1. Offline install support (manifest + service worker in production) — done.
2. Five-star wanted level with escalating police response — done.
3. Accessibility and input breadth (gamepad + on-screen touch controls) — done.

Do not rebase the project onto the OpenCity codebase.

## Consequences

- The game keeps its Kino map, lore, tests and build pipeline.
- Future OpenCity-inspired systems (helicopters, boats, save slots, weather)
  are tracked as backlog items instead of a rewrite.
- If a full rebase is ever wanted, it must be an explicit product decision with
  the Kino content and tests migrated, not a silent replacement.
