#!/usr/bin/env node
/**
 * Street-level imagery fetcher for the KINO VICE zones.
 *
 * Reads credentials from .env.local (gitignored):
 *   MAPILLARY_TOKEN=...      Mapillary API token (preferred source)
 *   GOOGLE_MAPS_API_KEY=...   Street View Static API (fallback, needs billing)
 *
 * Cells come from the Kino block census (docs/kino-vice/kino-block-census.json)
 * or from a 250 m grid over the Hermosillo baked data. For each urban/park
 * cell it tries Mapillary first and falls back to Street View only when
 * Mapillary has no imagery.
 *
 * Outputs: docs/kino-vice/evidence/streetview/<zone>/<provider>/...
 *
 * Usage:
 *   node scripts/fetchStreetLevel.mjs                       # all zones
 *   node scripts/fetchStreetLevel.mjs --zone hermosillo     # one zone
 *   node scripts/fetchStreetLevel.mjs --no-google           # Mapillary only
 *   node scripts/fetchStreetLevel.mjs --dry-run             # list cells
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ENV_FILE = path.join(ROOT, '.env.local');
const OUT = path.join(ROOT, 'docs/kino-vice/evidence/streetview');
const CELL_SIZE = 250;

const M_PER_LAT = 111320.0;

const ZONES = {
  kino: {
    lat0: 28.825693,
    lon0: -111.939444,
    census: 'docs/kino-vice/kino-block-census.json',
  },
  hermosillo: {
    lat0: 29.080337,
    lon0: -110.958532,
    baked: 'src/config/maps/hermosilloBakedData.json',
  },
};

function readEnv() {
  const env = {};
  if (fs.existsSync(ENV_FILE)) {
    for (const line of fs.readFileSync(ENV_FILE, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && m[2]) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return env;
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) return false;
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return true;
}

/** Cells of a zone: census cells (Kino) or a grid over the baked data (Hermosillo). */
function cellsForZone(zone) {
  if (zone.census) {
    const census = JSON.parse(fs.readFileSync(path.join(ROOT, zone.census), 'utf8'));
    return census.cells.filter((c) => c.classification === 'urbano' || c.classification === 'parque');
  }
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, zone.baked), 'utf8'));
  const xs = data.buildings.map((b) => b.x);
  const zs = data.buildings.map((b) => b.z);
  const minX = Math.floor(Math.min(...xs) / CELL_SIZE) * CELL_SIZE;
  const minZ = Math.floor(Math.min(...zs) / CELL_SIZE) * CELL_SIZE;
  const maxX = Math.ceil(Math.max(...xs) / CELL_SIZE) * CELL_SIZE;
  const maxZ = Math.ceil(Math.max(...zs) / CELL_SIZE) * CELL_SIZE;
  const cells = [];
  for (let z = minZ; z < maxZ; z += CELL_SIZE) {
    for (let x = minX; x < maxX; x += CELL_SIZE) {
      const count = data.buildings.filter((b) => b.x >= x && b.x < x + CELL_SIZE && b.z >= z && b.z < z + CELL_SIZE).length;
      if (count === 0) continue;
      const id = `x${String(x).replace('-', 'm')}z${String(z).replace('-', 'm')}`;
      cells.push({
        id,
        center: { x: x + CELL_SIZE / 2, z: z + CELL_SIZE / 2 },
        bounds: { minX: x, minZ: z, maxX: x + CELL_SIZE, maxZ: z + CELL_SIZE },
        buildings: count,
      });
    }
  }
  return cells;
}

async function mapillaryCell(cell, token, zone, mPerLon) {
  const dir = path.join(OUT, zone, 'mapillary');
  fs.mkdirSync(dir, { recursive: true });
  const { minX, minZ, maxX, maxZ } = cell.bounds;
  const minLon = ZONES[zone].lon0 + minX / mPerLon;
  const maxLon = ZONES[zone].lon0 + maxX / mPerLon;
  const maxLat = ZONES[zone].lat0 - minZ / M_PER_LAT;
  const minLat = ZONES[zone].lat0 - maxZ / M_PER_LAT;
  const url =
    'https://graph.mapillary.com/images?fields=id,thumb_1024_url,captured_at' +
    `&bbox=${minLon},${minLat},${maxLon},${maxLat}&limit=3&access_token=${token}`;
  const res = await fetch(url);
  if (!res.ok) return 0;
  const { data = [] } = await res.json();
  let saved = 0;
  for (const img of data) {
    const file = path.join(dir, `${cell.id}-${img.id}.jpg`);
    if (img.thumb_1024_url && (await download(img.thumb_1024_url, file))) saved += 1;
  }
  return saved;
}

async function googleCell(cell, key, zone, mPerLon) {
  const dir = path.join(OUT, zone, 'google');
  fs.mkdirSync(dir, { recursive: true });
  const lat = ZONES[zone].lat0 - cell.center.z / M_PER_LAT;
  const lon = ZONES[zone].lon0 + cell.center.x / mPerLon;
  const meta = await fetch(
    `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lon}&key=${key}`,
  ).then((r) => r.json());
  if (meta.status === 'REQUEST_DENIED') return 'denied';
  if (meta.status !== 'OK') return 0;
  const img = `https://maps.googleapis.com/maps/api/streetview?size=640x480&location=${lat},${lon}&key=${key}`;
  return (await download(img, path.join(dir, `${cell.id}.jpg`))) ? 1 : 0;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const noGoogle = args.includes('--no-google');
const zoneArg = args.indexOf('--zone');
const zoneIds = zoneArg >= 0 ? [args[zoneArg + 1]] : Object.keys(ZONES);

const env = readEnv();
const stats = {};
let googleDenied = false;

for (const zone of zoneIds) {
  const conf = ZONES[zone];
  if (!conf) throw new Error(`unknown zone: ${zone}`);
  const cells = cellsForZone(conf);
  const mPerLon = 111320.0 * Math.cos((conf.lat0 * Math.PI) / 180);
  console.log(`${zone}: ${cells.length} cells`);
  if (dryRun) continue;

  const s = { mapillaryCells: 0, mapillaryImages: 0, googleCells: 0, emptyCells: 0 };
  for (const cell of cells) {
    let got = 0;
    if (env.MAPILLARY_TOKEN) {
      got = await mapillaryCell(cell, env.MAPILLARY_TOKEN, zone, mPerLon);
      if (got > 0) {
        s.mapillaryCells += 1;
        s.mapillaryImages += got;
      }
    }
    if (got === 0 && !noGoogle && !googleDenied && env.GOOGLE_MAPS_API_KEY) {
      const g = await googleCell(cell, env.GOOGLE_MAPS_API_KEY, zone, mPerLon);
      if (g === 'denied') {
        googleDenied = true;
        console.log('google: billing not enabled, skipping Google for the rest of the run');
      } else if (g > 0) {
        s.googleCells += 1;
        got = g;
      }
    }
    if (got === 0) s.emptyCells += 1;
  }
  stats[zone] = s;
}

if (!dryRun) console.log(JSON.stringify(stats, null, 1));
