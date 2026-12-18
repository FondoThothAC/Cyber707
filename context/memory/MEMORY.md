# Cross-AI Project Memory — KINO VICE

> **Read this first.** This file is the single entry point for any AI session
> (Claude, Gemini, Codex, OpenCode) that continues KINO VICE.
> Last updated: **2026-12-13**.

## What this project is

**KINO VICE** is a 3D open-world crime/tycoon game that runs 100% offline in the
browser. It is set in **Bahía de Kino** and the fictional inland city of
**Hillo**, Sonora, Mexico, across five decades (1958–2009).

- **Saga:** 5 seasons, 53 missions (one per year), Ortega family.
- **Season 1:** 1958–1969, 12 missions, Kino + Hillo + corridor.
- **First build:** vertical slice 1958–1960 (3 missions, 2 businesses,
  3 minigames).
- **Player copy:** Spanish first (Sonoran Spanish). English can come later.
- **Code, docs, identifiers, commits:** English only.
- **Data:** local simulation + `localStorage`. No Firebase, no online ranking,
  no external network assets.

## Current state (2026-12-18)

- Working directory: `/Volumes/SSD1TB/gta hillo`.
- Repo bootstrapped from the MIT-licensed engine
  `github.com/jggomez/gta-cali-learn-claude`.
- Branch `feat/kino-vice-bootstrap`; first commit holds the full project.
- **Phase 1 complete:** every Cali/CDMX/learning/Firebase system is removed from
  the build; `WorldMapConfig` + `KINO_MAP` everywhere.
- **Phase 2 wired:** pure contracts `src/types/{world,mission,economy,save}.ts`,
  era `1958`, `MissionRunner` driven by a lean `MissionDirector`, `EconomyRuntime`
  + `SaveManager` connected to `GameApp`, unit and integration tests green.
- **Phase 3–4 foundation:** Kino/Hillo 3D districts from baked OSM data, vertical
  slice missions, businesses and minigames.
- **Phase 5 foundation:** "Desierto y Mar" theme, 1958 fleet data, Kino radio,
  period waterfront props, E2E evidence screenshots.
- **Verification:** `typecheck`, `lint`, 187 unit/integration tests, `build` and
  the Playwright Kino smoke suite all pass (see the 2026-12-18 log).
- **Remaining:** full business/minigame UI, character wardrobe pass, art polish.

## Read order for a new session

1. `HANDOFF.md` (root) — status, commands, next task.
2. `docs/kino-vice/spec.md` — what the game is and must do.
3. `docs/kino-vice/PLAN.md` — phases and exit criteria.
4. `docs/kino-vice/season-1-bible.md` — story, missions, businesses.
5. `docs/kino-vice/world-map.md` — map contract and coordinates.
6. `context/memory/architecture.md` — engine reality and target design.
7. `context/memory/conventions.md` — SDD/TDD workflow and guardrails.
8. Latest file in `context/memory/log/`.

## Next task

**Polish the vertical slice.** The Cali purge is done and the game boots as KINO
VICE. Next: business/minigame UI panels, Sonoran character wardrobe, and the
remaining art pass (comments/tests that still name Cali-era content).

## Non-negotiables

- The game must stay fully playable offline. Never add a fake backend, a
  remote leaderboard, or an external asset fetch.
- `src/simulation/` and `src/missions/` import only `src/types/` and
  `src/config/`; zero `three` or DOM dependencies.
- The MIT license and the original copyright notice are preserved. The
  engine lineage is credited; in-game Claude/DevHack promotion is removed.
- Player-facing copy lives only in `src/config/locale*.ts`.
- One mission per year; free roam between missions.
- The vertical slice is the first deliverable, not the full 53-mission saga.

## Decision log (short)

| Date | Decision |
|---|---|
| 2026-12-13 | Reuse the MIT engine; new local repo; no remote yet. |
| 2026-12-13 | Title: **KINO VICE**. Setting: Bahía de Kino + Hillo, Sonora. |
| 2026-12-13 | 5 seasons, 53 missions, Ortega family saga, chronological from 1958. |
| 2026-12-13 | Businesses are era-gated; framework supports all, content per era. |
| 2026-12-13 | Map is era-layered on one terrain; future seasons add layers. |
| 2026-12-13 | First build: 1958–1960 vertical slice (3 missions, 2 businesses, 3 minigames). |
| 2026-12-18 | Two DLC-style sagas: Sol de Plomo (1954 prequel) + Ortega saga (1958–2009), 106 missions. |
