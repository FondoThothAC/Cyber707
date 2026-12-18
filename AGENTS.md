# AGENTS.md — KINO VICE

## 1. Project Overview & Tech Stack

**KINO VICE** is a playable 3D third-person open-world crime/tycoon game set in
Bahía de Kino and the fictional inland city of Hillo, Sonora, Mexico (1958–2009).
It runs 100% offline in the browser: TypeScript 5 (strict), Vite 6, Three.js
(local GLBs + procedural 1950s fleet, CC0 1K PBR textures, HDRI skies), Web Audio
API + offline Web Speech API (`es-MX` voices), and Vitest + Playwright.

The project is built on the MIT-licensed engine of
`github.com/jggomez/gta-cali-learn-claude` (physics, traffic, police, rendering,
audio, HUD). All Cali/CDMX content and all Claude/DevHack learning systems are
being removed. The original MIT copyright notice is preserved.

## 2. Executable Commands

- **Install**: `npm install`
- **Dev**: `npm run dev -- --port 4173` (serves `http://localhost:4173`)
- **Test**: `npm test` (Vitest unit + integration, headless)
- **E2E**: `npx playwright test --config=tests/e2e/playwright.config.mjs`
  (dev server on 4173 must be running)
- **Typecheck**: `npm run typecheck`
- **Lint**: `npm run lint`
- **Build**: `npm run build` (production Vite bundle in `dist/`)
- **Full gate**: `npm run typecheck && npm run lint && npm test && npm run build`

Firebase scripts and emulators are legacy and must not be used or restored.

## 3. Architecture & Coding Conventions

- **Directory Layout**:
  - `src/types/`: shared immutable contracts (`world`, `mission`, `economy`, `save`).
  - `src/config/`: maps (`maps/kino.ts`, `maps/pois.ts`), eras (`eras/1958.ts`),
    balance, language and player copy (`localeEs.ts` active; `localeEn.ts` later;
    `localeCity.ts` always-Spanish diegetic copy).
  - `src/simulation/`: pure Three.js-free physics, AABB collisions, traffic,
    police pursuit, and `GameWorld`.
  - `src/missions/`: pure `MissionRunner` + `MissionDef` data in `defs/season-1/`.
  - `src/economy/`: pure business framework (`runtime.ts`) + `catalog/` data.
  - `src/minigames/`: fishing, race, delivery, lottery, drift, casino, photo.
  - `src/save/`: versioned `localStorage` schema, migrations, storage adapter.
  - `src/world/`: Three.js builders by district, era layers, vehicle/people
    meshes, materials, renderer, asset loader.
  - `src/audio/`: procedural radio/SFX and voice fallback (no-op without audio).
  - `src/ui/` + `src/styles/`: 1958 paper-ledger HUD, minimap, business UI,
    title/pause/victory screens.
  - `src/game/`: `GameApp` composition root, `InputManager`, quality governor.
  - `tests/unit/`, `tests/integration/`, `tests/e2e/`: mirror `src/` by module.
  - `docs/kino-vice/`: `spec.md`, `PLAN.md`, `season-1-bible.md`, `world-map.md`,
    `economy.md`, `test-matrix.md`, `adr-NNN-*.md`, `evidence/`.
- **Key Invariants**:
  - Code, identifiers, types, comments, docs, and commits MUST be strictly in
    English. Player-facing copy lives only in `src/config/locale*.ts`; in-world
    signage, ads, radio and street shouts stay Spanish in `localeCity.ts`.
  - Keep `src/simulation/`, `src/missions/`, `src/economy/`, and `src/save/`
    strictly decoupled from `three` and DOM APIs (SOLID / KISS / TDD).
  - Data source is `local-client-simulation` (in-memory + `localStorage`). No
    Firebase, no online leaderboard, no telemetry, no external network assets.
  - The game MUST stay fully playable offline; never add fake backend stubs or
    runtime CDN fetches.
  - Never commit on `main`/`master`/`develop`; use Conventional Commits on
    `feat/<slug>` branches.
  - Require empirical `exit code 0` tests plus real browser Playwright E2E
    evidence before completion.
  - The vertical slice (1958–1960) is the only approved first build; do not
    expand scope to the full 52-mission saga without an explicit decision.

## 4. Design & Persistent Memory

- **UI Design System (`DESIGN.md`)**: Read root [DESIGN.md](./DESIGN.md)
  (“Desierto y Mar”, 1958 paper-ledger UI, WCAG AA). Keep feature UI deltas in
  `## Design` of `docs/kino-vice/spec.md` (<= 30 lines).
- **Cross-Session AI Memory (`context/memory/`)**:
  - Read [context/memory/MEMORY.md](./context/memory/MEMORY.md) at session start.
  - Read [HANDOFF.md](./HANDOFF.md) for status, commands and the next task.
  - Consult [context/memory/architecture.md](./context/memory/architecture.md)
    and [context/memory/conventions.md](./context/memory/conventions.md).
  - Append to `context/memory/log/YYYY-MM-DD.md` at the end of every session;
    update `MEMORY.md` and `HANDOFF.md` when the state changes.
  - Legacy Cali memory lives in `context/memory/archive/cali/`; it is historical,
    not current guidance.

## 5. SDD / TDD Workflow

1. **Spec**: update `docs/kino-vice/spec.md` (or module doc) with behaviour and
   acceptance criteria.
2. **ADR**: record architecture decisions in `docs/kino-vice/adr-NNN-*.md`.
3. **Test**: add failing tests to `docs/kino-vice/test-matrix.md` and `tests/`.
4. **Implement**: smallest change that makes the tests pass.
5. **Verify**: typecheck, lint, unit/integration, build, Playwright; screenshot
   evidence for UI/world changes.
6. **Memory**: update `MEMORY.md` + daily log; commit on a feature branch.

## 6. Current Phase

**Phase 1 — Clean arcade.** Remove Claude/Firebase/learning/Cali/CDMX content,
generalize the world and mission contracts, rename metadata, keep the engine
green. See `HANDOFF.md` §5 for the task queue.
