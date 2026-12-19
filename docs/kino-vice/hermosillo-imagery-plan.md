# Hermosillo 1:1 imagery plan (API budget)

Goal: cross-check the built Hermosillo zone against real satellite and map data,
starting at the centre and expanding ring by ring, without wasting API calls.

## Sources and cost

| Source | Key | Cost | Budget rule |
|---|---|---|---|
| **Esri World Imagery** (satellite) | none | free | 1 request per 1.2 km sector, cached on disk; never refetch a sector |
| **OSM maps** (roads, parks, buildings) | none | free | already baked 1:1 from the Overpass extract |
| **Mapillary** (street level) | `MAPILLARY_TOKEN` | token limits | 90 images already saved; no new calls until the centre comparison needs them, then max 1 per cell |
| **Google Street View** | `GOOGLE_MAPS_API_KEY` | needs billing | 0 calls until billing is enabled |

## Sector grid

- Sector = 1,200 m square at 1600×1600 px (0.75 m/px).
- Ring 0 = centre sector (the whole baked town core, buildings span ~1.2 km).
- Ring 1 = the 8 sectors around it → 3.6 × 3.6 km.
- Ring 2 = 16 sectors → 6 × 6 km. Further rings only if needed.

## Request budget

| Step | New requests | Cumulative |
|---|---:|---:|
| Ring 0 (done) | 1 | 1 |
| Ring 1 (done) | 8 | 9 |
| Ring 2 (done) | 16 | 25 |

The capture script keeps a manifest with every sector already downloaded and
skips them on later runs, so expanding never repeats a request.

## OSM extract and world clip

The Overpass extract now covers ring 1 (1,900 m radius, 2.4 MB). The world clip
expands gradually: 600 → 900 → 1200 → 1500 → 1800 → **2100 (current ceiling, 2400 needs LOD)**. Aerial capture
cost: 52.5 s at 900 and 1200, 55.0 s at 1500, 57.6 s at 1800, 62 s at 2100.

## Order of work

1. Ring 0 satellite + block census of the centre.
2. Compare against `docs/kino-vice/evidence/aerial/hermosillo.png` (our world).
3. Mapillary pass over the centre cells (1 image per cell max).
4. Ring 1, compare, then decide if Ring 2 is worth it.
