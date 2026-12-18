# ADR-006 — Era-gated business catalog

- **Status:** accepted
- **Date:** 2026-12-13

## Context

The product vision says “include all businesses” (abarrotes, cybercafé, hotel,
casino, etc.). The story starts in 1958. A cybercafé or a legal casino in 1958
would be an anachronism and would break the decade progression.

## Decision

- The **framework** supports every business kind.
- The **content catalog** is era-gated with `eraFrom`/`eraTo`.
- 1958–1969 offers: abarrotes, taller, cantina, gasolinera, cine, hotel and a
  clandestine game room.
- Later eras add: discoteca, marisquería, motel (1970s); videoclub, arcade
  (1980s); cybercafé, legal casino (1990s); marina, spa, tours (2000s).
- UI shows locked businesses with an era hint (“Disponible en 1990”), not a
  broken button.

## Alternatives considered

1. **All businesses in all eras.** Simple, but breaks the setting and the
   chronological promise.
2. **Only two businesses per era.** Too thin for the “tycoon” pillar.
3. **Separate games per era.** Rejected: one saga, one save, one family.

## Consequences

**Positive:** historical coherence; each season has a fresh business layer;
“all businesses” is satisfied across the saga; the framework is written once.

**Negative:** players must wait for later seasons to run a cybercafé/casino;
content must be authored per era.

**Mitigation:** the vertical slice proves the framework with two businesses; the
Season 1 catalog adds five more; later seasons add their own with data only.
