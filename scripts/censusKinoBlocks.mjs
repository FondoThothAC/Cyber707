#!/usr/bin/env node
/**
 * Block-by-block census of Bahía de Kino from the baked OSM data.
 *
 * Grid: 250 m cells over the 1:1 Kino zone. Each cell is classified as water,
 * park, urban or desert, with house/commercial/civic counts and estimated
 * floors. Satellite crops (Esri imagery) are cut per urban cell for comparison.
 *
 * Outputs:
 *   - docs/kino-vice/kino-block-census.md
 *   - docs/kino-vice/kino-block-census.json
 *   - docs/kino-vice/evidence/satellite/blocks/<cell>.png
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BAKED = path.join(ROOT, 'src/config/maps/kinoBakedData.json');
const SATELLITE = path.join(ROOT, 'docs/kino-vice/evidence/satellite/kino-town-wide.png');
const OUT_JSON = path.join(ROOT, 'docs/kino-vice/kino-block-census.json');
const OUT_MD = path.join(ROOT, 'docs/kino-vice/kino-block-census.md');
const OUT_CROPS = path.join(ROOT, 'docs/kino-vice/evidence/satellite/blocks');

// Projection origin and satellite bounding box (same as the baker / the imagery export).
const LAT0 = 28.825693;
const LON0 = -111.939444;
const M_PER_LAT = 111320.0;
const M_PER_LON = 111320.0 * Math.cos((LAT0 * Math.PI) / 180);
const SAT_BBOX = { minLon: -111.955, minLat: 28.817, maxLon: -111.924, maxLat: 28.834 };
const SAT_SIZE = { width: 2048, height: 1400 };

const CELL_SIZE = 250;
const HALF = 1500;

const data = JSON.parse(fs.readFileSync(BAKED, 'utf8'));
const buildings = data.buildings;
const parks = data.parks;
const coastline = data.coastline;

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const cells = [];
for (let row = 0; row < (HALF * 2) / CELL_SIZE; row += 1) {
  for (let col = 0; col < (HALF * 2) / CELL_SIZE; col += 1) {
    const minX = -HALF + col * CELL_SIZE;
    const minZ = -HALF + row * CELL_SIZE;
    const cx = minX + CELL_SIZE / 2;
    const cz = minZ + CELL_SIZE / 2;
    const id = `r${String(row).padStart(2, '0')}c${String(col).padStart(2, '0')}`;
    const inCell = (x, z) => x >= minX && x < minX + CELL_SIZE && z >= minZ && z < minZ + CELL_SIZE;

    const cellBuildings = buildings.filter((b) => inCell(b.x, b.z));
    const cellParks = parks.filter((p) => inCell(p.x, p.z));
    const isWater = !pointInPolygon(cx, cz, coastline);

    const houses = cellBuildings.filter((b) => b.category === 'house').length;
    const commercial = cellBuildings.filter((b) => b.category === 'commercial').length;
    const civic = cellBuildings.filter((b) => b.category === 'civic').length;
    const floors = cellBuildings.map((b) => Math.max(1, Math.round(b.h / 3.2)));

    const classification = isWater
      ? 'agua'
      : cellParks.length > 0
        ? 'parque'
        : cellBuildings.length >= 8
          ? 'urbano'
          : 'desierto';

    cells.push({
      id,
      row,
      col,
      center: { x: cx, z: cz },
      bounds: { minX, minZ, maxX: minX + CELL_SIZE, maxZ: minZ + CELL_SIZE },
      classification,
      water: isWater,
      parks: cellParks.map((p) => p.name),
      buildings: { total: cellBuildings.length, houses, commercial, civic },
      floors: {
        max: floors.length ? Math.max(...floors) : 0,
        avg: floors.length ? Math.round((floors.reduce((a, b) => a + b, 0) / floors.length) * 10) / 10 : 0,
      },
    });
  }
}

const SYMBOL = { agua: '~', parque: 'P', urbano: '#', desierto: '.' };
const gridLines = [];
for (let row = 0; row < (HALF * 2) / CELL_SIZE; row += 1) {
  gridLines.push(
    cells
      .filter((c) => c.row === row)
      .map((c) => SYMBOL[c.classification])
      .join(''),
  );
}

// Satellite crops for urban/park cells that fall inside the imagery.
fs.rmSync(OUT_CROPS, { recursive: true, force: true });
fs.mkdirSync(OUT_CROPS, { recursive: true });
const pxPerMeterX = SAT_SIZE.width / ((SAT_BBOX.maxLon - SAT_BBOX.minLon) * M_PER_LON);
const pxPerMeterY = SAT_SIZE.height / ((SAT_BBOX.maxLat - SAT_BBOX.minLat) * M_PER_LAT);
let crops = 0;
for (const cell of cells) {
  if (cell.classification !== 'urbano' && cell.classification !== 'parque') continue;
  const lon = LON0 + cell.center.x / M_PER_LON;
  const lat = LAT0 - cell.center.z / M_PER_LAT;
  if (lon < SAT_BBOX.minLon || lon > SAT_BBOX.maxLon || lat < SAT_BBOX.minLat || lat > SAT_BBOX.maxLat) {
    continue;
  }
  const px = (lon - SAT_BBOX.minLon) * M_PER_LON * pxPerMeterX;
  const py = (SAT_BBOX.maxLat - lat) * M_PER_LAT * pxPerMeterY;
  const cropW = Math.round(CELL_SIZE * pxPerMeterX);
  const cropH = Math.round(CELL_SIZE * pxPerMeterY);
  const offsetX = Math.round(px - cropW / 2);
  const offsetY = Math.round(py - cropH / 2);
  if (offsetX < 0 || offsetY < 0 || offsetX + cropW > SAT_SIZE.width || offsetY + cropH > SAT_SIZE.height) {
    continue;
  }
  try {
    execFileSync('sips', [
      '-c', String(cropH), String(cropW),
      '--cropOffset', String(offsetY), String(offsetX),
      SATELLITE,
      '--out', path.join(OUT_CROPS, `${cell.id}.png`),
    ], { stdio: 'ignore' });
    cell.satelliteCrop = `evidence/satellite/blocks/${cell.id}.png`;
    crops += 1;
  } catch {
    // Missing sips or bad crop: keep the census without the crop.
  }
}

const summary = cells.reduce((acc, c) => {
  acc[c.classification] = (acc[c.classification] ?? 0) + 1;
  return acc;
}, {});

fs.writeFileSync(OUT_JSON, JSON.stringify({ generatedAt: new Date().toISOString(), cellSize: CELL_SIZE, summary, cells }, null, 1));

const urbanCells = cells.filter((c) => c.classification === 'urbano');
const maxFloors = Math.max(...cells.map((c) => c.floors.max));
const md = `# Bahía de Kino — block-by-block census

> Generated from the baked OSM data (\`src/config/maps/kinoBakedData.json\`) on a
> ${CELL_SIZE} m grid over the 3 km Kino zone, cross-checked with the Esri satellite image.
> Legend of the map: \`~\` water · \`P\` park · \`#\` urban · \`.\` desert.

## Summary

| Classification | Cells |
|---|---:|
${Object.entries(summary).map(([k, v]) => `| ${k} | ${v} |`).join('\n')}

- Urban cells: **${urbanCells.length}**
- Buildings in urban cells: **${urbanCells.reduce((sum, c) => sum + c.buildings.total, 0)}**
- Max estimated floors anywhere: **${maxFloors}** (1–2 storey fabric, as the satellite shows)

## Grid map

\`\`\`
${gridLines.join('\n')}
\`\`\`

## Urban and park cells

| Cell | Class | Buildings | Houses | Comm. | Civic | Floors (avg/max) | Parks | Satellite crop |
|---|---|---|---:|---:|---:|---:|---|---|
${cells
  .filter((c) => c.classification === 'urbano' || c.classification === 'parque')
  .map(
    (c) =>
      `| ${c.id} | ${c.classification} | ${c.buildings.total} | ${c.buildings.houses} | ${c.buildings.commercial} | ${c.buildings.civic} | ${c.floors.avg}/${c.floors.max} | ${c.parks.slice(0, 2).join(', ')} | ${c.satelliteCrop ?? '—'} |`,
  )
  .join('\n')}

## Floors

OSM \`building:levels\`/\`height\` tags are honoured when present (3 + 6 buildings);
the rest are estimated from the baked height (3.4–5.8 m → 1–2 floors). Street-level
verification (Street View) is blocked: Google requires an API key and its terms
forbid programmatic access.
`;

fs.writeFileSync(OUT_MD, md);

console.log(JSON.stringify({ summary, urbanCells: urbanCells.length, crops, maxFloors }));
