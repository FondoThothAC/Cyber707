# ADR-008 — Spanish-first player copy, English code and docs

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The inherited game is bilingual (ES/EN) with Caleño voices and a language
toggle. KINO VICE is set in Sonora and the primary audience is Spanish-speaking.
Maintaining two complete locales during the vertical slice doubles copy work and
test surface.

## Decision

- **Ship Spanish (Mexico) only in the vertical slice.** All UI, mission,
  dialogue, business and radio copy is Spanish.
- **Keep the locale architecture** (`localeEs.ts`, `localeEn.ts`,
  `localeCity.ts`, `language.ts`) so English can be added later without
  refactoring.
- **Code, identifiers, comments, docs and commits stay English.**
- **Diegetic city copy** (signs, ads, street shouts) is always Spanish.
- **Voices** use `es-MX` Web Speech when available, then `es-CO`/`es-ES`, then a
  local MP3 fallback, then silent no-op. Subtitles are Spanish in VS.
- The ES/EN toggle is hidden until an English locale is complete and tested.

## Alternatives considered

1. **Ship ES + EN in VS.** Doubles copy and review; delays the slice.
2. **English-only.** Wrong for the setting and audience.
3. **No locale layer, inline Spanish.** Fastest initially, unmaintainable and
   violates the language invariant.

## Consequences

**Positive:** one high-quality locale; faster content; voices match the setting;
English remains a data-only addition later.

**Negative:** English-speaking players wait; the ES/EN toggle tests are removed
from VS.

**Mitigation:** keep locale keys stable, avoid grammar concatenation, and add a
pseudo-locale test that catches hardcoded strings.
