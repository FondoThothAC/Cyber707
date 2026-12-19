# Hermosillo 1:1 satellite and map cross-check

Real satellite sectors: `docs/kino-vice/evidence/satellite/hermosillo/ring0|ring1/`
(manifest with every bbox in `.../hermosillo/manifest.json`).
Our world: `docs/kino-vice/evidence/aerial/hermosillo.png`.
Plan and API budget: `docs/kino-vice/hermosillo-imagery-plan.md`.

## API budget used (2026-12-18)

| Source | Requests | Notes |
|---|---:|---|
| Esri World Imagery | 9 | Ring 0 (centre) = 1, ring 1 = 8. Cached in the manifest; reruns skip them. |
| Mapillary | 90 images | Already saved in `evidence/streetview/hermosillo/mapillary/`. No new calls made. |
| Google Street View | 0 | Billing disabled; skipped automatically. |
| OSM maps | 0 online | Extract already baked 1:1. |

## Ring 0 (centre sector, 1.2 km)

What the real satellite shows: a dense grid of attached low-rise blocks with
interior patios, two diagonal avenues, a circular plaza with trees, a large
park, the baseball stadium on the west edge and a highway interchange at the
north edge.

What the baked world has (from `hermosilloBakedData.json`):

| Feature | Baked | Satellite | Verdict |
|---|---|---:|---|
| Buildings | 1,844 | dense low-rise fabric | matches in scale |
| Estimated floors | 1,249 × 1 floor, 595 × 2 floors (max 7.4 m) | overwhelmingly 1–2 storeys | matches |
| Road segments | 670 | grid + diagonals | matches topology |
| Parks / plazas | 79 (Plaza Zaragoza, Hidalgo, Catedral...) | parks and plazas present | matches |
| Baseball stadium | present: Estadio "Miguel Castro Servín" at (-586, -107) | big stadium on the west edge | matches |

## Ring 1 (8 surrounding sectors)

Satellite captured (8 sectors) and the OSM extract now covers ring 1 too
(Overpass, 1,900 m radius, 2.4 MB, 3,978 ways). Full-extract map census per ring:

| Ring | Highway ways | Building ways | Leisure | Amenity |
|---|---:|---:|---:|---:|
| 0 (centre) | 1,608 | 310 | 156 | 369 |
| 1 | 1,144 | 110 | 46 | 306 |
| 2 | 1 | 0 | 0 | 0 |

The 3D world expands gradually: this step renders up to 900 m (4,913 baked
buildings, 1,298 roads, 112 parks). The full ring-1 data is already on disk, so
later steps only raise the world clip (1200 → 1500 → 1800) once buildings get
LOD or instancing.

## Next steps (in order, when decided)

1. ~~Add the missing stadium.~~ Done: baked as a sports park (79 total).
2. Expand the OSM extract to ring 1, re-bake, and compare the new sectors.
3. Mapillary pass over the centre cells (max 1 image per cell) to check floors
   from street level where imagery exists.
