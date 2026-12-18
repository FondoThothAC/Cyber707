# HANDOFF — KINO VICE

> **Audience:** another AI coding session (Claude, Gemini, Codex, OpenCode) or a
> human collaborator who needs to continue the project without the original chat.
> **Status date:** 2026-12-18.
> **Current branch:** `feat/kino-vice-bootstrap` (local only, no remote).

## 1. One-paragraph summary

KINO VICE is an offline 3D open-world crime/tycoon browser game set in Bahía de
Kino and the fictional inland city of Hillo, Sonora, Mexico. It spans five
seasons (1958–2009), one mission per year (52 total), following the Ortega
family as they build a business empire. The project reuses the MIT-licensed
TypeScript + Three.js + Vite engine of `gta-cali-learn-claude` (physics,
traffic, police, rendering, audio, HUD) but replaces all Cali/CDMX content and
all Claude/DevHack learning systems. The first deliverable is a vertical slice
set in 1958–1960: Kino Viejo, a Hillo mining district, three missions, the
abarrotes and taller businesses, and fishing/race/delivery minigames.

## 2. Where we are

| Area | State |
|---|---|
| Repo | Local git repo, branch `feat/kino-vice-bootstrap`, no remote. |
| Install | `npm install` done (250 packages). |
| Baseline | See `context/memory/log/2026-12-18.md`. |
| Docs | Season 1 spec, plan, map, economy, test matrix and ADRs written. |
| Code | **KINO VICE**: Cali/CDMX/learning content removed; Kino world, slice missions, economy and save wired. |
| Legacy | Cali docs in `docs/legacy/`; Cali memory in `context/memory/archive/cali/`. |
| Next | Polish the vertical slice: business/minigame UI, wardrobe, art pass. |

**The game boots as KINO VICE** (`npm run dev -- --port 4173`). Typecheck, lint,
187 unit/integration tests, build and the Playwright smoke suite pass.

## 3. Read order

1. `context/memory/MEMORY.md` — active state and next task.
2. `docs/kino-vice/spec.md` — product spec and acceptance criteria.
3. `docs/kino-vice/PLAN.md` — phases, tasks, exit criteria.
4. `docs/kino-vice/season-1-bible.md` — story, 12 missions, businesses.
5. `docs/kino-vice/world-map.md` — coordinates, districts, map contract.
6. `docs/kino-vice/economy.md` — business framework.
7. `docs/kino-vice/test-matrix.md` — TDD plan.
8. `context/memory/architecture.md` — engine as-is and target.
9. `context/memory/conventions.md` — workflow and guardrails.
10. `docs/kino-vice/adr-*.md` — decisions already made; do not re-litigate.

## 4. Commands

```bash
cd "/Volumes/SSD1TB/gta hillo"
npm install
npm run dev -- --port 4173        # http://localhost:4173
npm test                          # Vitest unit + integration
npm run typecheck
npm run lint
npm run build
npx playwright test --config=tests/e2e/playwright.config.mjs   # dev server must be running
```

Firebase scripts (`test:rules`, `test:e2e:reto`) are legacy and must be deleted
in Phase 1. Do not run them as part of the KINO VICE definition of done.

## 5. Immediate task queue

1. **Business UI:** a ledger panel for buying businesses and collecting income
   (the `B` shortcut buys the next affordable one).
2. **Minigame UI:** fishing (pier), street race and cargo delivery screens
   returning `MinigameResult` and paying cash.
3. **Wardrobe pass:** Sonoran 1958 outfits/heads on the citizen rigs.
4. **Art pass:** replace remaining Cali-era comments/test strings, tune Kino
   lighting and props.
5. **Keep the engine green:** `npm run typecheck && npm run lint && npm test && npm run build`
   plus the Playwright suite after each change.
6. **Commit** on the feature branch with Conventional Commits.

## 6. File map (engine as-is)

| Path | Role | Phase 1 action |
|---|---|---|
| `src/simulation/gameWorld.ts` | Headless player/vehicle/pedestrian/police world | Keep; rename map types |
| `src/simulation/physics.ts` | AABB collisions, vehicle dynamics | Keep |
| `src/simulation/trafficAi.ts` | Traffic routes and driving | Keep |
| `src/missions/missionDirector.ts` | 1,711-line Cali mission state machine | Replace with data-driven runner |
| `src/config/caliMap.ts` | Cali map contract + data | Replace with `kinoMap.ts` |
| `src/config/cdmxMap.ts` | CDMX bonus arena | Delete |
| `src/config/mission5Layout.ts` | Cali bank layout | Delete / rewrite for heist |
| `src/config/roadGraph.ts` | GPS routing | Keep; feed Kino roads |
| `src/world/worldRenderer.ts` | Three.js scene, map switch hardcoded | Generalize to builder registry |
| `src/world/caliLandmarks.ts` | 6,907-line Cali world builder | Archive reference; delete from build |
| `src/world/cdmxLandmarks.ts` | 642-line second-city builder | Use as pattern; delete from build |
| `src/world/vehicleMeshes.ts` | Procedural vehicles | Keep; add 1950s fleet |
| `src/world/calenoPeople.ts` | Character look/wardrobe | Keep; rewrite Sonora wardrobe |
| `src/audio/audioEngine.ts` | Procedural radio/SFX | Keep; rewrite stations/ads |
| `src/audio/voiceEngine.ts` | Web Speech + MP3 voices | Keep; new Kino lines |
| `src/game/gameApp.ts` | Composition root | Rewrite wiring |
| `src/ui/hudController.ts` | HUD/title/pause | Rewrite copy + active map |
| `src/ui/minimapRenderer.ts` | 2D GPS minimap | Keep; active map |
| `src/types/game.ts` | Shared contracts | Generalize + add economy types |
| `src/config/locale*.ts` | Player copy | Rewrite for Kino (ES first) |

## 7. Architectural rules (repeat of the non-negotiables)

- `src/simulation/` and `src/missions/` are headless. No `three`, no DOM.
- All player copy comes from locale files. No hardcoded Spanish in components.
- All content is data-driven: missions, businesses, era layers, map districts.
- No network at runtime. Local assets only. Local save only.
- MIT license and original copyright notice are preserved.

## 8. Known risks

- **Scope:** 52 missions + all businesses + 5 eras is a multi-year project. The
  vertical slice is the only approved first build. Do not expand it silently.
- **Art gap:** the source has modern Cali/CDMX assets, not 1950s Sonora. Expect
  procedural low-poly buildings/vehicles and CC0 textures; no paid assets.
- **Mission rewrite:** the current director is Cali-specific and huge. Replace
  it, don't patch it.
- **Map size:** 1.6 km × 1.6 km with two cities needs batching/LOD. Budget
  draw calls and test on integrated GPUs.
- **Licensing:** keep `LICENSE` and `public/ASSETS_LICENSE.md`; add provenance
  for every new asset.

## 9. How to update this handoff

At the end of every session:

1. Append a dated entry to `context/memory/log/YYYY-MM-DD.md`.
2. Update the “Current state” section of `context/memory/MEMORY.md`.
3. Update the immediate task queue here if the next task changed.
4. Never delete a decision; supersede it with a new ADR.
