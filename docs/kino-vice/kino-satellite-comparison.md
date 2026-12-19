# Kino block-by-block satellite comparison

Real satellite imagery: `docs/kino-vice/evidence/satellite/kino-town-wide.png`
(Bahía de Kino, 28.825693 −111.939444). Our world captures:
`docs/kino-vice/evidence/aerial/kino_wide.png`, `kino_norte.png`,
`kino_playa.png`, `kino_este.png`.

## What the satellite shows vs. what the world has

| Sector (colonia) | Satellite shows | Our world (OSM bake) | Verdict |
|---|---|---|---|
| **Centro** | Dense low-rise core, plaza, church, shops, pier at the coast | 163 OSM houses + 409 infill, 15 commercial, 18 civic, 5 parks | Matches |
| **Artesanos** | Tight grid, mixed houses and shops | 145 OSM houses + 89 infill, 13 commercial, 1 park | Matches |
| **Colisio** | Residential grid plus sports fields | 18 OSM houses + 486 infill, 6 commercial, 5 civic, 4 parks | Matches |
| **Alcatraz** | Sandy residential edge | 21 OSM houses + 338 infill, 4 commercial | Matches |
| **Las Fuentes** | Modern residential sprawl | 648 infill houses | Matches |
| **La Cruz** | Coastal strip, beachfront | 10 OSM houses + 827 infill, 2 commercial, 2 parks | Matches |
| **Kino Nuevo** | Sparse beachfront, hotels | 12 OSM houses + 97 infill, 2 commercial | Matches |
| **Estero Santa Cruz (SE)** | Estuary / wetlands | Water outside the land polygon (sea hazard) | Matches |

## Floors per building (1 / 2 / 3)

- The satellite fabric is overwhelmingly **1–2 storeys**, with a few larger commercial or hotel volumes.
- OSM only tags `building:levels` on **3** Kino buildings and `height` on **6**; the baker now honours those tags. Everything else gets an area-based height of 3.4–5.8 m, i.e. 1–2 floors.
- **Street View is not accessible**: Google requires an API key and its terms forbid programmatic access, so no per-building floor count can be read from street level in this environment.

## Parks, canals and water

- **Parks / canchas:** 12 leisure polygons in OSM (Plaza Municipal, baseball and football fields, sports courts, Kino Mágico, Billares Brenda...), all visible on the satellite as green or dirt courts, all rendered in the game.
- **Canals:** the Kino extract has no `waterway` features. The visible water is the Mar de Cortés and the estuary, both handled as water outside the land polygon.

## Street-level sources checked (2026-12-18)

| Source | Access | Coverage in Kino |
|---|---|---|
| **Google Street View** | Needs a Google API key; terms forbid programmatic access | Blocked |
| **Mapillary / KartaView** | API tokens required | Blocked |
| **Panoramax** (open, no key) | Public API reachable (`HTTP 200`) | **No imagery** (`features: []` for the Kino bbox) |

So per-building floor counts cannot be verified from street level in this
environment. To continue, provide Google Street View API access (or street-level
imagery with a token). Until then the floors come from OSM tags where present
(3 + 6 buildings) and from the baked height estimate (3.4–5.8 m → 1–2 floors).

## Alternative providers checked (not Google)

| Provider | Street-level product | Access needed | Usable here? |
|---|---|---|---|
| **Apple** | Look Around | MapKit JS token (Apple Developer account) | No |
| **Bing / Microsoft** | Streetside | Azure Maps key | No |
| **Yandex** | Panoramas | API key; coverage mostly Russia | No |
| **Mapillary** | Street imagery | Free account token | No (no token) |
| **KartaView** | Street imagery | Account/API key | No |
| **Panoramax** | Open street imagery | None (public API) | Coverage empty for Kino |
| **Esri World Imagery** | High-res satellite | None (public REST) | **Yes** (already used) |

All street-level providers except Panoramax require credentials; Panoramax has no
Kino imagery. The satellite fabric remains the only imagery source for this area.

## Floor reading from satellite

At the ~1.4 m/px Esri resolution the roof shadows of the dense blocks read as
single-storey flat roofs with occasional two-storey volumes, matching the census
estimate (1–2 floors, max 3 for the church/commercial). This is an eyeball
estimate, not a measured count.

## Mapillary coverage (2026-12-18, token available)

Mapillary was queried with the project token (`MAPILLARY_TOKEN` in `.env.local`):

| Area | Query | Images |
|---|---|---|
| Kino (3 km zone) | bbox −111.955,28.817,−111.924,28.834 | **0** |
| Hermosillo centro | bbox −110.99,29.06,−110.93,29.10 | 100+ (limit reached) |
| CDMX (sanity check) | bbox −99.20,19.38,−99.10,19.46 | 100+ (limit reached) |

`scripts/fetchStreetLevel.mjs` now covers both zones: it saves Mapillary
thumbnails per 250 m cell and only falls back to Google when Mapillary has
nothing (Google is skipped automatically while billing is disabled).

- Kino: 53 cells → 0 images (no Mapillary coverage at all).
- Hermosillo: 36 cells → **90 images in 30 cells**, saved under
  `docs/kino-vice/evidence/streetview/hermosillo/mapillary/` (6 cells empty).

So for Kino, street-level verification remains impossible with Mapillary;
Google Street View needs billing enabled on the Cloud project.
