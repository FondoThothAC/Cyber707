# ADR-007 — 1950s art from procedural geometry + CC0 assets

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The inherited engine ships modern Cali/CDMX buildings, vehicles and characters.
KINO VICE starts in 1958 Sonora: adobe storefronts, dirt streets, 1940s–50s
American cars, fishing pangas, period clothing. We have no budget for custom
modeling or paid asset packs, and the game must remain offline and
redistributable.

## Decision

- **Blockout first:** simple procedural boxes/planes with correct scale and
  silhouettes; playable before final art.
- **Procedural hero assets:** period vehicles, carts, crates, nets, pumps,
  lamps, signs and furniture built from Three.js primitives with the existing
  PBR materials.
- **CC0/MIT textures only**, added to `public/ASSETS_LICENSE.md` with source and
  modifications. Reuse the existing Poly Haven 1K sets where they fit.
- **Reuse character rigs** (`caleno.glb`, `valeria.glb`, `character.glb`) with
  new period wardrobe/colors; do not ship Cali outfits.
- **Audio:** procedural Web Audio music/SFX + local CC0 samples; voices via
  Web Speech with MP3 fallback.
- **No GTA/Rockstar assets, logos, music or trade dress.**

## Alternatives considered

1. **Buy a 1950s asset pack.** Violates the open-source-only rule and the
   offline/redistribution requirement.
2. **Use modern assets and ignore the era.** Breaks the core premise.
3. **Photoreal custom modeling.** Too slow for a solo/AI project; blockout and
   stylized low-poly fit the scope better.

## Consequences

**Positive:** zero licensing cost; consistent art direction; fast iteration;
assets are small and offline.

**Negative:** procedural art has a quality ceiling; vehicles and characters need
careful silhouette work; the 1950s look must be carried by color, signage,
props and lighting.

**Mitigation:** spend the art budget on 3–4 hero vehicles, 6 hero facades, the
title screen and the UI; keep the rest stylized and readable. Validate with
screenshots in `docs/kino-vice/evidence/`.
