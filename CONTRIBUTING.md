# Contributing to KINO VICE

## Before you start

Read, in order:

1. [`HANDOFF.md`](./HANDOFF.md) — current status and next task.
2. [`AGENTS.md`](./AGENTS.md) — project rules for humans and AI agents.
3. [`docs/kino-vice/spec.md`](./docs/kino-vice/spec.md) — what we are building.
4. [`docs/kino-vice/PLAN.md`](./docs/kino-vice/PLAN.md) — phases and exit gates.
5. [`context/memory/conventions.md`](./context/memory/conventions.md) — SDD/TDD
   workflow.

## Setup

```bash
npm install
npm run dev -- --port 4173
```

## Workflow

1. Create a branch from `main`: `feat/<slug>`, `fix/<slug>`, `docs/<slug>` or
   `chore/<slug>`. Never commit directly on `main`.
2. Write or update the spec line and the failing test first.
3. Implement the smallest change that makes the test pass.
4. Run the full gate:
   ```bash
   npm run typecheck && npm run lint && npm test && npm run build
   ```
5. For UI/world changes, run the Playwright suite with the dev server up and
   save a screenshot in `docs/kino-vice/evidence/`.
6. Commit with a Conventional Commit message in English.
7. Update `context/memory/MEMORY.md` and the daily log.

## Rules

- **Language:** code, identifiers, comments, docs and commits in English.
  Player-facing copy in Spanish, only in `src/config/locale*.ts`.
- **Offline:** no online backend, no leaderboard, no telemetry, no external
  asset fetches. Local save only.
- **Headless core:** `src/simulation/`, `src/missions/`, `src/economy/` and
  `src/save/` must not import `three` or DOM APIs.
- **Data-driven:** missions, businesses, map districts and era layers are data,
  not one-off code.
- **Era accuracy:** no anachronisms in the 1958 layer. Businesses, vehicles,
  clothing, signage and UI must match the active era.
- **Assets:** MIT, Apache-2.0, CC0 or public domain only. Add every asset to
  `public/ASSETS_LICENSE.md` with source and license. No paid or
  non-commercial assets.
- **No GTA/Rockstar** trademarks, assets, music or trade dress.

## Tests

- Unit tests for pure logic; integration tests for flows; Playwright only for
  real browser behaviour.
- Deterministic tests: inject seeds, never use `Math.random()` or wall-clock
  time in core logic.
- One behaviour per test; no snapshot tests for gameplay state.
- No `test.only`, no skipped tests without an issue link, no retry-until-green.

The TDD plan and coverage matrix live in
[`docs/kino-vice/test-matrix.md`](./docs/kino-vice/test-matrix.md).

## Pull requests

- Small, focused, one logical change.
- Include the test results and evidence links.
- Do not mix content, engine and art in one PR if it can be split.
- Update the docs and memory before requesting review.

## License

By contributing, you agree that your code is licensed under the MIT license of
this repository and that your assets are contributed under a compatible
permissive license documented in `public/ASSETS_LICENSE.md`.
