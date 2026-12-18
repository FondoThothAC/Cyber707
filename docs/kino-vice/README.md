# KINO VICE — Documentation Index

> Entry point for the design and delivery docs. Read in this order.

| Doc | What it answers |
|---|---|
| [`../../HANDOFF.md`](../../HANDOFF.md) | Where are we, how do I run it, what is next? |
| [`../../context/memory/MEMORY.md`](../../context/memory/MEMORY.md) | Cross-AI state and decision log |
| [`spec.md`](./spec.md) | What the game is and what the vertical slice must do |
| [`PLAN.md`](./PLAN.md) | Phases, estimates, exit gates, roadmap |
| [`season-1-bible.md`](./season-1-bible.md) | Story, cast, 12 missions, businesses |
| [`world-map.md`](./world-map.md) | Coordinates, districts, roads, landmarks, era layers |
| [`economy.md`](./economy.md) | Business framework, formulas, tests |
| [`test-matrix.md`](./test-matrix.md) | TDD coverage plan and quality gates |
| [`adr-001-reuse-mit-engine.md`](./adr-001-reuse-mit-engine.md) | Why we reuse the MIT engine |
| [`adr-002-era-layered-world.md`](./adr-002-era-layered-world.md) | One terrain, era layers |
| [`adr-003-data-driven-missions.md`](./adr-003-data-driven-missions.md) | Mission defs + pure runner |
| [`adr-004-local-save-no-backend.md`](./adr-004-local-save-no-backend.md) | Local-only save |
| [`adr-005-seamless-region-map-registry.md`](./adr-005-seamless-region-map-registry.md) | One seamless Kino+Hillo region |
| [`adr-006-era-gated-businesses.md`](./adr-006-era-gated-businesses.md) | Businesses by decade |
| [`adr-007-1950s-art-procedural-cc0.md`](./adr-007-1950s-art-procedural-cc0.md) | Procedural + CC0 art |
| [`adr-008-spanish-first.md`](./adr-008-spanish-first.md) | Spanish-first, English code |

## Conventions

- Player-facing copy: Spanish (Sonora), only in `src/config/locale*.ts`.
- Code, docs, identifiers, commits: English.
- No Claude, DevHack, Firebase, Cali or CDMX content in shipped paths.
- One mission per year; the vertical slice is 1958–1960.

## Evidence

Screenshots and Playwright traces go in `evidence/<milestone>/`. The release
checklist in `PLAN.md` §8 references them.
