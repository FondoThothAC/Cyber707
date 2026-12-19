# CDMX centre mini-DLC zone

Third city connected to the world at `CDMX_OFFSET = (7000, 0)` (world half size 8000).
Built 1:1 from the real OSM extract of the Zócalo area (19.4326, −99.1332),
`scripts/data/cdmx_osm.xml` (Overpass, 1.1 km radius, 3.7 MB).

## What is in the world

| Element | Count |
|---|---:|
| Baked buildings | 1,208 (784 real OSM footprints) |
| Commercial | 210 |
| Civic | 36 |
| Parks / plazas | 83 |
| Road segments | 319 |

World clip of the CDMX zone: 700 m (mini-DLC step), with the full 2×2 km extract
on disk to expand gradually (the same clip manifest approach as Hermosillo).

## Satellite cross-check

Real Esri imagery of the Zócalo: `docs/kino-vice/evidence/satellite/cdmx-centro.png`
(bbox −99.1392,19.4272,−99.1272,19.4380, one API request).
Our world: `docs/kino-vice/evidence/aerial/cdmx.png`.

The satellite shows the Zócalo plaza with the Cathedral and National Palace and
dense red-roofed blocks; the world reproduces the plaza as a large open space
with dense blocks and street grid around it.

## Not used

The Sketchfab "Asphalt 7 Miami" map the director linked is copyrighted game
content (Gameloft/Ubisoft) with a non-permissive license, so it cannot be used;
the zone is built from open OSM data instead.
