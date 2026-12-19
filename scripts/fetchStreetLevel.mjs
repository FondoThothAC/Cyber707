#!/usr/bin/env node
/**
 * Street-level imagery fetcher for the Kino block census.
 *
 * Reads credentials from .env.local (gitignored):
 *   MAPILLARY_TOKEN=...      Mapillary API token (preferred source)
 *   GOOGLE_MAPS_API_KEY=...   Street View Static API (fallback)
 *
 * For every urban/park cell of docs/kino-vice/kino-block-census.json it tries
 * Mapillary first and falls back to Street View when Mapillary has no imagery:
 *   - Mapillary: searches images inside the cell bbox and downloads thumbnails.
 *   - Google: checks Street View metadata at the cell center and downloads the
 *     panorama when coverage exists (status OK).
 *
 * Outputs: docs/kino-vice/evidence/streetview/mapillary/<cell>-<id>.jpg
 *          docs/kino-vice/evidence/streetview/google/<cell>.jpg
 *
 * Usage:
 *   node scripts/fetchStreetLevel.mjs              # Mapillary first, Google fallback
 *   node scripts/fetchStreetLevel.mjs mapillary    # only Mapillary
 *   node scripts/fetchStreetLevel.mjs google       # only Google
 *   node scripts/fetchStreetLevel.mjs --dry-run    # list cells, no requests
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CENSUS = path.join(ROOT, 'docs/kino-vice/kino-block-census.json');
const ENV_FILE = path.join(ROOT, '.env.local');
const OUT = path.join(ROOT, 'docs/kino-vice/evidence/streetview');

const LAT0 = 28.825693;
const LON0 = -111.939444;
const M_PER_LAT = 111320.0;
const M_PER_LON = 111320.0 * Math.cos((LAT0 * Math.PI) / 180);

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
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  return true;
}

/** Mapillary imagery for one cell. Returns the number of images saved. */
async function mapillaryCell(cell, token) {
  const dir = path.join(OUT, 'mapillary');
  fs.mkdirSync(dir, { recursive: true });
  const { minX, minZ, maxX, maxZ } = cell.bounds;
  const minLon = LON0 + minX / M_PER_LON;
  const maxLon = LON0 + maxX / M_PER_LON;
  const maxLat = LAT0 - minZ / M_PER_LAT;
  const minLat = LAT0 - maxZ / M_PER_LAT;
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

/** Google Street View for one cell. Returns 1 when a panorama was saved. */
async function googleCell(cell, key) {
  const dir = path.join(OUT, 'google');
  fs.mkdirSync(dir, { recursive: true });
  const lat = LAT0 - cell.center.z / M_PER_LAT;
  const lon = LON0 + cell.center.x / M_PER_LON;
  const meta = await fetch(
    `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lon}&key=${key}`,
  ).then((r) => r.json());
  if (meta.status !== 'OK') return 0;
  const img = `https://maps.googleapis.com/maps/api/streetview?size=640x480&location=${lat},${lon}&key=${key}`;
  return (await download(img, path.join(dir, `${cell.id}.jpg`))) ? 1 : 0;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const onlyMapillary = args.includes('mapillary') && !args.includes('google');
const onlyGoogle = args.includes('google') && !args.includes('mapillary');

const census = JSON.parse(fs.readFileSync(CENSUS, 'utf8'));
const cells = census.cells.filter((c) => c.classification === 'urbano' || c.classification === 'parque');
console.log(`${cells.length} urban/park cells`);

if (dryRun) {
  console.log('mapillary first, google fallback');
  console.log(cells.slice(0, 5).map((c) => c.id).join(', '), '...');
  process.exit(0);
}

const env = readEnv();
if (!env.MAPILLARY_TOKEN && !env.GOOGLE_MAPS_API_KEY) {
  console.log('missing MAPILLARY_TOKEN and GOOGLE_MAPS_API_KEY in .env.local');
  process.exit(1);
}

const stats = { mapillaryCells: 0, mapillaryImages: 0, googleCells: 0, emptyCells: 0 };
for (const cell of cells) {
  let got = 0;
  if (!onlyGoogle && env.MAPILLARY_TOKEN) {
    got = await mapillaryCell(cell, env.MAPILLARY_TOKEN);
    if (got > 0) {
      stats.mapillaryCells += 1;
      stats.mapillaryImages += got;
    }
  }
  if (got === 0 && !onlyMapillary && env.GOOGLE_MAPS_API_KEY) {
    got = await googleCell(cell, env.GOOGLE_MAPS_API_KEY);
    if (got > 0) stats.googleCells += 1;
  }
  if (got === 0) stats.emptyCells += 1;
}

console.log(JSON.stringify(stats));
