#!/usr/bin/env node
/**
 * Ring-by-ring Esri satellite capture for the Hermosillo 1:1 cross-check.
 *
 * Sectors are 1,200 m squares at 1600x1600 px (0.75 m/px). Ring 0 is the town
 * centre, ring 1 the 8 sectors around it, ring 2 the next 16, and so on.
 * Every downloaded sector is recorded in a manifest and skipped on later runs,
 * so expanding never repeats an API request.
 *
 * Usage:
 *   node scripts/captureHermosilloSatellite.mjs --ring 0
 *   node scripts/captureHermosilloSatellite.mjs --ring 0,1
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/kino-vice/evidence/satellite/hermosillo');
const MANIFEST = path.join(OUT, 'manifest.json');

const LAT0 = 29.080337;
const LON0 = -110.958532;
const M_PER_LAT = 111320.0;
const M_PER_LON = 111320.0 * Math.cos((LAT0 * Math.PI) / 180);
const SECTOR_M = 1200;
const SIZE = 1600;

const ringArg = process.argv.indexOf('--ring');
const rings = ringArg >= 0 ? process.argv[ringArg + 1].split(',').map(Number) : [0];

fs.mkdirSync(OUT, { recursive: true });
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : [];
const done = new Set(manifest.map((m) => m.file));

for (const ring of rings) {
  const sectors = [];
  for (let row = -ring; row <= ring; row += 1) {
    for (let col = -ring; col <= ring; col += 1) {
      if (Math.max(Math.abs(row), Math.abs(col)) !== ring) continue;
      sectors.push({ row, col });
    }
  }
  for (const { row, col } of sectors) {
    const file = `ring${ring}/r${row}c${col}.png`;
    if (done.has(file)) {
      console.log(`skip ${file} (cached)`);
      continue;
    }
    const x = col * SECTOR_M;
    const z = row * SECTOR_M;
    const half = SECTOR_M / 2;
    const minLon = LON0 + (x - half) / M_PER_LON;
    const maxLon = LON0 + (x + half) / M_PER_LON;
    const maxLat = LAT0 - (z - half) / M_PER_LAT;
    const minLat = LAT0 - (z + half) / M_PER_LAT;
    const bbox = [minLon, minLat, maxLon, maxLat].map((v) => v.toFixed(6)).join(',');
    const url =
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export' +
      `?bbox=${bbox}&bboxSR=4326&imageSR=4326&size=${SIZE},${SIZE}&format=png&f=image`;
    const res = await fetch(url, { headers: { 'User-Agent': 'KinoVice-dev/1.0' } });
    if (!res.ok) {
      console.log(`${file}: HTTP ${res.status}, stop`);
      break;
    }
    fs.mkdirSync(path.join(OUT, `ring${ring}`), { recursive: true });
    fs.writeFileSync(path.join(OUT, file), Buffer.from(await res.arrayBuffer()));
    manifest.push({ ring, row, col, bbox, file, fetchedAt: new Date().toISOString() });
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
    console.log(`saved ${file} (${bbox})`);
  }
}
