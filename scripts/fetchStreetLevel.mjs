#!/usr/bin/env node
/**
 * Street-level imagery fetcher for the Kino block census.
 *
 * Reads credentials from .env.local (gitignored):
 *   GOOGLE_MAPS_API_KEY=...   Street View Static API
 *   MAPILLARY_TOKEN=...      Mapillary API token
 *
 * For every urban/park cell of docs/kino-vice/kino-block-census.json it:
 *   - Google: checks Street View metadata at the cell center and downloads the
 *     panorama when coverage exists (status OK).
 *   - Mapillary: searches images inside the cell bbox and downloads thumbnails.
 *
 * Outputs: docs/kino-vice/evidence/streetview/google/<cell>.jpg
 *          docs/kino-vice/evidence/streetview/mapillary/<cell>-<id>.jpg
 *
 * Usage:
 *   node scripts/fetchStreetLevel.mjs              # both providers
 *   node scripts/fetchStreetLevel.mjs google       # only Google
 *   node scripts/fetchStreetLevel.mjs mapillary    # only Mapillary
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

async function fetchGoogle(cells, key) {
  const dir = path.join(OUT, 'google');
  fs.mkdirSync(dir, { recursive: true });
  let hits = 0;
  for (const cell of cells) {
    const lat = LAT0 - cell.center.z / M_PER_LAT;
    const lon = LON0 + cell.center.x / M_PER_LON;
    const meta = await fetch(
      `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lon}&key=${key}`,
    ).then((r) => r.json());
    if (meta.status !== 'OK') {
      console.log(`${cell.id} google: ${meta.status}`);
      continue;
    }
    const img = `https://maps.googleapis.com/maps/api/streetview?size=640x480&location=${lat},${lon}&key=${key}`;
    if (await download(img, path.join(dir, `${cell.id}.jpg`))) hits += 1;
  }
  return hits;
}

async function fetchMapillary(cells, token) {
  const dir = path.join(OUT, 'mapillary');
  fs.mkdirSync(dir, { recursive: true });
  let hits = 0;
  for (const cell of cells) {
    const { minX, minZ, maxX, maxZ } = cell.bounds;
    const minLon = LON0 + minX / M_PER_LON;
    const maxLon = LON0 + maxX / M_PER_LON;
    const maxLat = LAT0 - minZ / M_PER_LAT;
    const minLat = LAT0 - maxZ / M_PER_LAT;
    const url =
      'https://graph.mapillary.com/images?fields=id,thumb_1024_url,captured_at' +
      `&bbox=${minLon},${minLat},${maxLon},${maxLat}&limit=3&access_token=${token}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`${cell.id} mapillary: HTTP ${res.status}`);
      continue;
    }
    const { data = [] } = await res.json();
    for (const img of data) {
      const file = path.join(dir, `${cell.id}-${img.id}.jpg`);
      if (img.thumb_1024_url && (await download(img.thumb_1024_url, file))) hits += 1;
    }
  }
  return hits;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const wantGoogle = dryRun || args.length === 0 || args.includes('google');
const wantMapillary = dryRun || args.length === 0 || args.includes('mapillary');

const census = JSON.parse(fs.readFileSync(CENSUS, 'utf8'));
const cells = census.cells.filter((c) => c.classification === 'urbano' || c.classification === 'parque');
console.log(`${cells.length} urban/park cells`);

if (dryRun) {
  console.log(cells.slice(0, 5).map((c) => c.id).join(', '), '...');
  process.exit(0);
}

const env = readEnv();
const results = {};

if (wantGoogle) {
  if (!env.GOOGLE_MAPS_API_KEY) {
    console.log('google: missing GOOGLE_MAPS_API_KEY in .env.local');
  } else {
    results.google = await fetchGoogle(cells, env.GOOGLE_MAPS_API_KEY);
  }
}

if (wantMapillary) {
  if (!env.MAPILLARY_TOKEN) {
    console.log('mapillary: missing MAPILLARY_TOKEN in .env.local');
  } else {
    results.mapillary = await fetchMapillary(cells, env.MAPILLARY_TOKEN);
  }
}

console.log(JSON.stringify(results));
