# Conventions — KINO VICE

> How we write code, content and commits. These rules are enforced in review and
> by the test suite. When a rule must change, write an ADR first.

## 1. Language

- **Code, identifiers, types, comments, docs, commit messages:** English.
- **Player-facing copy:** Spanish first, from `src/config/locale*.ts` only.
  - `localeEs.ts` — UI, missions, dialogue, business copy (Spanish).
  - `localeEn.ts` — optional English UI; not required for the vertical slice.
  - `localeCity.ts` — diegetic city copy that always stays Spanish (signs,
    billboards, radio ads, street shouts).
- **Never** hardcode Spanish strings in components, renderers or simulation.
- **Naming in-world:** Spanish names are data values (`"Abarrotes Ortega"`), not
  identifiers. Identifiers stay English (`abarrotesOrtega`).
- **Voice lines:** spoken in Sonoran Spanish; English UI shows subtitles.
  `es-MX` is the preferred speech locale; fall back to `es-CO`/`es-ES`, then
  silent no-op.

## 2. Spec-Driven Development (SDD)

Every feature follows this order:

1. **Spec:** update `docs/kino-vice/spec.md` (or the relevant module doc) with
   the behaviour, inputs, outputs, failure modes and acceptance criteria.
2. **Decision:** if the feature changes architecture, add
   `docs/kino-vice/adr-NNN-<slug>.md` with context, decision, consequences.
3. **Tests:** add the failing tests to the matrix in
   `docs/kino-vice/test-matrix.md`, then implement them.
4. **Implementation:** smallest change that makes the tests pass.
5. **Evidence:** screenshots/E2E output in `docs/kino-vice/evidence/`.
6. **Memory:** update `context/memory/MEMORY.md` and append to the daily log.

No code without a spec line. No architectural change without an ADR. No
“temporary” Cali/Claude code left behind.

## 3. Test-Driven Development (TDD)

- **Red → green → refactor.** Write the test first; watch it fail for the right
  reason; implement; refactor with the test green.
- Test names describe behaviour, not implementation:
  `buying the abarrotes deducts cash and sets owned=true`.
- Pure modules (`simulation`, `missions`, `economy`, `save`, `config`) must be
  testable in Node with no DOM and no WebGL.
- Determinism: inject `rng`/`seed`; never call `Math.random()` in core logic.
- Avoid snapshot tests for gameplay logic; assert state and ledger values.
- Every bug fix gets a regression test.
- E2E only for things that need a real browser: boot, input, WebGL, audio
  unlock, save across reload, offline network assertion.

### Test layout

```
tests/unit/<module>/<file>.test.ts
tests/integration/<flow>.test.ts
tests/e2e/<feature>.spec.mjs
tests/helpers/                # builders, fake storage, seeds
```

### Minimum gates

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --config=tests/e2e/playwright.config.mjs
```

A task is not done until all five pass (E2E only when UI/runtime changed).

## 4. Module boundaries

- `src/simulation/` and `src/missions/` and `src/economy/` may import
  `src/types/` and `src/config/` only. No `three`, no DOM, no `window`.
- `src/world/` may import `three` and `src/types/`; never mission logic.
- `src/ui/` renders snapshots; never mutates game state.
- `src/game/GameApp` is the only composition root.
- Cross-module communication uses readonly snapshots and explicit commands.
- No circular imports. If two modules need the same type, it moves to
  `src/types/`.

## 5. Data-driven content

- Missions: `MissionDef` objects in `src/missions/defs/season-1/`.
- Businesses: `BusinessDef` objects in `src/economy/catalog/`.
- Map districts/landmarks/roads: data in `src/config/maps/`.
- Era layers: `EraConfig` + `EraLayerDef` in `src/config/eras/`.
- Dialogue: locale keys, never inline strings.
- Balance: numbers in `src/config/gameBalance.ts`, not scattered in code.

Adding a mission/business/district should not require editing the runtime.

## 6. Simulation and determinism

- Fixed timestep in `GameApp`; simulation never reads wall-clock time.
- All randomness via injected seed (`mulberry32` or equivalent).
- No floating-point equality in tests; use tolerance helpers.
- Headless autopilot must beat every mission with a documented seed set.
- Police/wanted logic stays in simulation; missions only request stars.

## 7. Save and versioning

- Every save has `version`. Never mutate an old schema in place.
- Add a migration function and a round-trip test for every version bump.
- Missing/corrupt storage falls back to a fresh game; boot never throws.
- Save keys are namespaced `kino_vice_*`; legacy `gta_cali_*` keys are ignored
  and optionally cleaned once.
- Autosave on: mission pass, day tick, purchase, page hide.

## 8. Assets and licensing

- Code: MIT. Keep `LICENSE` with the original DevHack copyright notice and add
  the KINO VICE copyright line below it.
- Assets: MIT, Apache-2.0, CC0 or public domain only. No paid, no
  non-commercial, no “free for personal use”.
- Every new asset is added to `public/ASSETS_LICENSE.md` with path, author,
  license, source URL and modifications.
- Prefer procedural geometry and existing CC0 PBR sets over new downloads.
- No external fonts, CDNs, analytics, trackers or runtime fetches.
- Do not use GTA/Rockstar trademarks, logos, music or assets. “Vice” in the
  title is a mood word, not a reference to a specific franchise asset.

## 9. Art and era rules

- The active era controls: architecture, vehicles, clothing, signage, props,
  radio, UI theme and business availability.
- Anachronisms are bugs: no cybercafé in 1958, no smartphones, no modern cars.
- 1958 palette: adobe sand, sea teal, sunset coral, brass, dust. Neon is rare
  and diegetic (carnival/bar signs), not a UI default.
- UI in 1958 is paper/ledger/rotary-phone; later eras evolve the UI.
- Every era layer is tagged `eraFrom`/`eraTo`; no hardcoded “if 1958” branches
  in renderers.

## 10. Git and commits

- Never commit on `main`, `master` or `develop`.
- Branches: `feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>`.
- Conventional Commits, English, imperative:
  `feat(missions): add data-driven runner`, `chore: remove firebase leaderboard`.
- One logical change per commit. Tests and code in the same commit.
- No generated artifacts (`dist/`, `node_modules/`, screenshots beyond evidence).
- No secrets, API keys or Firebase config.

## 11. Definition of done

- Spec and tests updated.
- Typecheck, lint, unit/integration, build green.
- E2E green when UI/runtime changed; screenshot attached.
- No legacy Claude/Firebase/Cali strings in shipped paths.
- `context/memory/MEMORY.md` + daily log updated.
- Commit on the feature branch with a Conventional Commit message.

## 12. AI handoff protocol

At the end of every session, the agent must:

1. Append a dated entry to `context/memory/log/YYYY-MM-DD.md` with:
   goal, changes, test results, decisions, blockers, next task.
2. Update the “Current state” block in `context/memory/MEMORY.md`.
3. Update `HANDOFF.md` if the next task changed.
4. Leave the working tree clean or explicitly list uncommitted files.

A new session must read `context/memory/MEMORY.md` and `HANDOFF.md` before
touching code.
