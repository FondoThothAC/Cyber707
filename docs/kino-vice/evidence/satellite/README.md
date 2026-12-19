# Satellite cross-checks

Real satellite imagery (Esri World Imagery, public) captured for the two locations
shared by the director, used to compare the built world with reality.

> **No Street View:** Google Street View needs a Google API key and its terms forbid
> programmatic access, so per-building floor counts cannot be checked that way here.

## Captures

| File | Area | Approx. bbox (lon/lat) |
|---|---|---|
| `hermosillo-centro.png` | Hermosillo Centro around 29.080337, −110.958532 | −110.9648,29.0749,−110.9523,29.0857 |
| `kino-centro.png` | Bahía de Kino town, pier and coast around 28.825693, −111.939444 | −111.955,28.818,−111.935,28.833 |

Reproduce with:

```bash
curl -A "KinoVice-dev/1.0" \
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=<minLon,minLat,maxLon,maxLat>&bboxSR=4326&imageSR=4326&size=1600,1200&format=png&f=image" \
  -o out.png
```

## What the satellite confirms

- **Bahía de Kino:** the coastline, the pier line into the sea, the dense low-rise street
  grid, the parks and sports courts, and the Carretera 100 crossing the town. The fabric is
  overwhelmingly 1–2 storeys.
- **Hermosillo Centro:** dense attached low-rise blocks with interior patios, the diagonal
  avenues, a stadium and the Cerro de la Campana. The KINO VICE extract reproduces the same
  street topology from OSM.

## What it cannot confirm

- **Floors per building:** OSM only tags `building:levels` on three Kino buildings (and
  `height` on six); the baker now uses those tags when present and falls back to area-based
  heights otherwise. Satellite shadows are not reliable enough at this resolution.
- **Canals:** the Kino extract has no `waterway` features; the water visible is the sea and
  the estuary. Parks and sports fields do come from OSM (`leisure`) and are baked.
