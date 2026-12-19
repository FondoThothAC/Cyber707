# Cyber707

> Repositorio del proyecto **KINO VICE**. Rama principal: este README.

<div align="center">

# KINO VICE

### Crimen, negocios y familia en Bahía de Kino, Sonora · 1958–2009

**An offline 3D open-world crime and tycoon game for the browser.**<br/>
From a failing corner store to a family empire, across five decades of Sonoran
sun, dust, sea and ambition.

![Status: pre-alpha](https://img.shields.io/badge/status-pre--alpha-c24a2c)
![License: MIT](https://img.shields.io/badge/license-MIT-0e6b73)
![Offline](https://img.shields.io/badge/runs-100%25%20offline-b8892b)

</div>

---

> **Status: pre-alpha.** The repository contains the reused MIT game engine, the
> Kino/Hillo world and the 1958–1960 vertical-slice foundation (missions, economy,
> save, minigames). The legacy Cali/CDMX content and the learning layer have been
> removed. See [`HANDOFF.md`](./HANDOFF.md).

## What is KINO VICE?

KINO VICE is a single-player, third-person open-world game set in **Bahía de
Kino** and the fictional inland city of **Hillo**, Sonora, Mexico. You follow
the **Ortega family** from 1958 to 2009: fishing, mining, hauling, running a
grocery store, opening a cantina, a cinema, a hotel and, eventually, an empire.

- **One mission per year.** 53 missions across five seasons; free roam between
  them.
- **Build businesses.** Buy properties, choose suppliers, stock shelves, set
  prices, hire staff, handle robberies and inspections.
- **Work the world.** Fishing, cargo deliveries, street races, lottery, drift
  duels, casino tables and photo tours.
- **Live the decades.** Kino and Hillo change with each era: dirt roads become
  highways, the port grows, the marina arrives, the casino opens.
- **Play offline.** Local assets, local save, no account, no telemetry.

## The saga

| Season | Years | Missions | Theme |
|---|---|---|---|
| **1** | 1958–1969 | 12 | Arrival, mine, port, first empire |
| **2** | 1970–1979 | 10 | Agricultural and industrial boom |
| **3** | 1980–1989 | 10 | Tourism, marina, debt crisis |
| **4** | 1990–1999 | 10 | Cybercafé, NAFTA, Hillo expansion |
| **5** | 2000–2009 | 11 | Casino/hotel, development, finale |

## First build — vertical slice

**1958–1960 · Kino Viejo + Malecón + Hillo Centro + Mina + Camino Viejo**

- 3 story missions: *Llegada a Kino*, *La mina*, *El puerto*.
- 2 businesses: abarrotes and taller.
- 3 minigames: fishing, street race, cargo delivery.
- 1.6 km × 1.6 km seamless map, 12 landmarks, 1950s fleet and paper-ledger UI.
- Data-driven missions, economy tick, era layers, versioned local save.

Read the full scope in [`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md).

## Quick start

```bash
npm install
npm run dev -- --port 4173
# open http://localhost:4173
```

Quality gates:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --config=tests/e2e/playwright.config.mjs
```

The Playwright suite needs the dev server running on port 4173.

## Controls (inherited, will be remapped for Kino)

| Key | Action |
|---|---|
| `WASD` / arrows | Drive or walk |
| `Shift` | Boost / sprint |
| `Space` | Handbrake / drift |
| `E` | Interact |
| `F` | Enter or exit a vehicle |
| `G` | Garage |
| `B` | Buy the next business |
| `R` | Radio |
| `C` | Camera |
| `T` | Day / night (debug) |
| `Esc` | Pause |

Final bindings and the 1958 HUD are specified in
[`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md).

## Tech stack

- TypeScript 5 (strict), Vite 6, Three.js 0.174.
- Headless simulation: physics, AABB collisions, traffic, police pursuit.
- Three.js world: local GLBs, procedural 1950s fleet, CC0 PBR textures, HDRI.
- Web Audio API for procedural radio/SFX; Web Speech API for `es-MX` voices.
- Vitest unit/integration + Playwright Chromium WebGL E2E.
- `localStorage` save, versioned, no backend.

## Documentation

| Doc | Purpose |
|---|---|
| [`HANDOFF.md`](./HANDOFF.md) | Status, commands, next task for a new session |
| [`context/memory/MEMORY.md`](./context/memory/MEMORY.md) | Cross-AI memory entry point |
| [`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md) | Product spec and acceptance criteria |
| [`docs/kino-vice/PLAN.md`](./docs/kino-vice/PLAN.md) | Phases, estimates, exit gates |
| [`docs/kino-vice/season-1-bible.md`](./docs/kino-vice/season-1-bible.md) | Story, cast, 12 missions |
| [`docs/kino-vice/world-map.md`](./docs/kino-vice/world-map.md) | Coordinates, districts, landmarks |
| [`docs/kino-vice/economy.md`](./docs/kino-vice/economy.md) | Business framework |
| [`docs/kino-vice/test-matrix.md`](./docs/kino-vice/test-matrix.md) | TDD plan |
| [`context/memory/architecture.md`](./context/memory/architecture.md) | Engine reality and target design |
| [`docs/kino-vice/`](./docs/kino-vice/) | ADRs and evidence |

## Lineage and license

KINO VICE is built on the MIT-licensed engine of
[`jggomez/gta-cali-learn-claude`](https://github.com/jggomez/gta-cali-learn-claude)
(physics, traffic, police, rendering, audio, HUD, test infrastructure). The
legacy city content and the learning layer have been removed; the engine
lineage is credited here and in [`LICENSE`](./LICENSE).

- **Code:** MIT. The original copyright notice is preserved.
- **Assets:** MIT, Apache-2.0, CC0 or public domain. See
  [`public/ASSETS_LICENSE.md`](./public/ASSETS_LICENSE.md).
- **No affiliation** with Rockstar Games or any other game publisher. No
  third-party game assets, music or trademarks are used.

## Contributing

Read [`AGENTS.md`](./AGENTS.md) and [`CONTRIBUTING.md`](./CONTRIBUTING.md).
Work on `feat/<slug>` branches, Conventional Commits, tests first, and never
commit on `main`.
