# ADR-002 — One terrain, era-layered world

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The saga spans 1958–2009 and the city changes every decade: paved roads, the
industrial zone, the marina, the casino/hotel, Hillo's expansion. Building a
separate map per era would multiply content and break continuity. Building only
the modern map and pretending it is 1958 would be anachronistic.

## Decision

Use **one terrain** for the whole region and mount **era-tagged layers** on top:

```ts
interface EraLayerDef {
  id: string;
  eraFrom: EraId;
  eraTo?: EraId;
  builder: WorldLayerBuilder;
}
```

- The renderer builds all layer groups once and toggles visibility by the active
  era.
- A replaced building has an old mesh (`eraTo`) and a new mesh (`eraFrom`).
- Colliders and traffic routes can be era-tagged too.
- The save stores the active era and year; loading reconstructs visibility.

## Alternatives considered

1. **Separate maps per era.** Clean isolation, but five times the world data,
   discontinuities and long loads.
2. **Modern map only.** Cheapest, but breaks the chronological premise.
3. **Rebuild the scene on era change.** Simple, but causes hitches and loses
   player context.

## Consequences

**Positive:** visible decade progression on the same streets; one terrain to
optimize; content can be added incrementally; saves stay small.

**Negative:** the renderer needs a layer registry and visibility rules; artists
must author replacement pairs; tests must assert no anachronistic layer is
visible.

**Mitigation:** start with only the 1958 layer in the vertical slice; add 1970+
layers after Season 1. Keep the layer API stable from day one.
