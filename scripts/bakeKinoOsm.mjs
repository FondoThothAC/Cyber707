#!/usr/bin/env node
/**
 * Offline build-time OpenStreetMap baker for Bahía de Kino (1:1 real-world meters).
 * Reads scripts/data/kino_osm.xml (zero runtime network) and generates:
 *   - src/config/maps/kinoBakedData.ts
 *   - docs/kino-vice/kino-1to1-census.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OSM_XML_PATH = path.join(ROOT, 'scripts/data/kino_osm.xml');
const OUT_TS_PATH = path.join(ROOT, 'src/config/maps/kinoBakedData.ts');
const OUT_CENSUS_MD = path.join(ROOT, 'docs/kino-vice/kino-1to1-census.md');

// Projection origin: exact Google Maps pin (28°49'32.5"N 111°56'22.0"W)
const LAT0 = 28.825693;
const LON0 = -111.939444;
const M_PER_LAT = 111320.0;
const M_PER_LON = 111320.0 * Math.cos((LAT0 * Math.PI) / 180);

// World half-size = 1500m (3.0 km x 3.0 km); clip features inside [-1460, 1460] x [-1180, 1180]
const CLIP_X = 1460;
const CLIP_Z = 1180;

function toXZ(lat, lon) {
  return {
    x: round2((lon - LON0) * M_PER_LON),
    z: round2(-(lat - LAT0) * M_PER_LAT),
  };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function decodeXml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseOsmXml(xml) {
  const nodes = new Map();
  const taggedNodes = [];
  const ways = [];

  // Parse self-closing nodes
  const selfNodeRe = /<node\s+([^>]*?)\/>/g;
  let m;
  while ((m = selfNodeRe.exec(xml)) !== null) {
    const attrs = m[1];
    const id = /id="([^"]+)"/.exec(attrs)?.[1];
    const lat = Number(/lat="([^"]+)"/.exec(attrs)?.[1]);
    const lon = Number(/lon="([^"]+)"/.exec(attrs)?.[1]);
    if (id && Number.isFinite(lat) && Number.isFinite(lon)) {
      nodes.set(id, { lat, lon });
    }
  }

  // Parse nodes with child tags
  const fullNodeRe = /<node\s+([^>]*?)>([\s\S]*?)<\/node>/g;
  while ((m = fullNodeRe.exec(xml)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const id = /id="([^"]+)"/.exec(attrs)?.[1];
    const lat = Number(/lat="([^"]+)"/.exec(attrs)?.[1]);
    const lon = Number(/lon="([^"]+)"/.exec(attrs)?.[1]);
    if (!id || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    nodes.set(id, { lat, lon });
    const tags = {};
    const tagRe = /<tag\s+k="([^"]+)"\s+v="([^"]*)"\s*\/>/g;
    let tm;
    while ((tm = tagRe.exec(body)) !== null) {
      tags[decodeXml(tm[1])] = decodeXml(tm[2]);
    }
    if (Object.keys(tags).length > 0) {
      taggedNodes.push({ id, lat, lon, tags });
    }
  }

  // Parse ways
  const wayRe = /<way\s+([^>]*?)>([\s\S]*?)<\/way>/g;
  while ((m = wayRe.exec(xml)) !== null) {
    const id = /id="([^"]+)"/.exec(m[1])?.[1];
    const body = m[2];
    if (!id) continue;
    const nds = [];
    const ndRe = /<nd\s+ref="([^"]+)"\s*\/>/g;
    let nm;
    while ((nm = ndRe.exec(body)) !== null) {
      nds.push(nm[1]);
    }
    const tags = {};
    const tagRe = /<tag\s+k="([^"]+)"\s+v="([^"]*)"\s*\/>/g;
    let tm;
    while ((tm = tagRe.exec(body)) !== null) {
      tags[decodeXml(tm[1])] = decodeXml(tm[2]);
    }
    ways.push({ id, nds, tags });
  }

  return { nodes, taggedNodes, ways };
}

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

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function douglasPeucker(pts, eps) {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let index = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distToSegment(pts[i].x, pts[i].z, first.x, first.z, last.x, last.z);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > eps) {
    const left = douglasPeucker(pts.slice(0, index + 1), eps);
    const right = douglasPeucker(pts.slice(index), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/**
 * Computes minimum-area oriented bounding box (x, z, w, d, yaw) for a 2D polygon.
 */
function computeObb(pts) {
  let bestArea = Infinity;
  let best = null;
  const uniquePts =
    pts.length > 1 && pts[0].x === pts[pts.length - 1].x && pts[0].z === pts[pts.length - 1].z
      ? pts.slice(0, -1)
      : pts;

  for (let i = 0; i < uniquePts.length; i++) {
    const a = uniquePts[i];
    const b = uniquePts[(i + 1) % uniquePts.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    if (dx * dx + dz * dz < 1e-4) continue;
    const angle = Math.atan2(dz, dx);
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);

    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const p of uniquePts) {
      const u = p.x * cos - p.z * sin;
      const v = p.x * sin + p.z * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const w = maxU - minU;
    const d = maxV - minV;
    const area = w * d;
    if (area < bestArea) {
      bestArea = area;
      const cu = (minU + maxU) / 2;
      const cv = (minV + maxV) / 2;
      const cosInv = Math.cos(angle);
      const sinInv = Math.sin(angle);
      best = {
        x: round2(cu * cosInv - cv * sinInv),
        z: round2(cu * sinInv + cv * cosInv),
        w: round2(Math.max(4, Math.min(w, 60))),
        d: round2(Math.max(4, Math.min(d, 60))),
        // Three.js rotation.y rotates +X toward -Z, so negate XZ angle
        yaw: round3(-angle),
      };
    }
  }
  return best;
}

function classifyColonia(x, z) {
  if (x < -700) return 'Kino Nuevo';
  if (z < -170 && x < 280) return 'Colisio';
  if (x > 600 && z < 400) return 'Las Fuentes';
  if (x < -220 && z >= -170 && z < 450) return 'Alcatraz';
  if (z >= -170 && z < 120 && x >= -220 && x <= 320) return 'Artesanos';
  if (z >= 450) return 'La Cruz';
  return 'Centro';
}

function seededHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const HOUSE_COLORS = [0xebd9be, 0xf5f0e6, 0xe6ccb2, 0xf2e6d0, 0xd99b66, 0xf0e1c6, 0xcfd4d8, 0xe8d5c4];
const HOUSE_TRIMS = [0x1e5f74, 0xb8522e, 0x5c3a21, 0x2b6cb0, 0xc9972c, 0x455a64];
const COMM_COLORS = [0xf8f3eb, 0xf4ebd9, 0xebd9be, 0xe8f0e4];
const COMM_TRIMS = [0xc62828, 0x2e4a1c, 0xb8522e, 0x1e5f74, 0xd81b60, 0xc9972c];

function main() {
  const xml = fs.readFileSync(OSM_XML_PATH, 'utf8');
  const { nodes, taggedNodes, ways } = parseOsmXml(xml);

  // 1. Build exact land polygon from OSM coastline + world bounds
  const coastWay = ways.find((w) => w.tags.natural === 'coastline');
  let coastPts = [];
  if (coastWay) {
    coastPts = coastWay.nds
      .map((id) => nodes.get(id))
      .filter(Boolean)
      .map((n) => toXZ(n.lat, n.lon));
    coastPts = douglasPeucker(coastPts, 8.0);
  }
  // Ensure coastline goes NW -> SE and close inland to form dry land polygon
  if (coastPts.length >= 2 && coastPts[0].x > coastPts[coastPts.length - 1].x) {
    coastPts.reverse();
  }
  const landPolygon = [
    { x: -1500, z: -1500 },
    ...coastPts.filter((p) => Math.abs(p.x) <= 1500 && Math.abs(p.z) <= 1500),
    { x: 1500, z: 1500 },
    { x: 1500, z: -1500 },
  ];

  // 2. Pier (Muelle Bahía de Kino)
  const pierWays = ways.filter((w) => w.tags.man_made === 'pier');
  let pierSpec = { startX: -395, startZ: 280, endX: -485, endZ: 365, width: 7 };
  if (pierWays.length > 0) {
    const pts = pierWays[0].nds
      .map((id) => nodes.get(id))
      .filter(Boolean)
      .map((n) => toXZ(n.lat, n.lon));
    if (pts.length >= 2) {
      pierSpec = {
        startX: pts[0].x,
        startZ: pts[0].z,
        endX: pts[pts.length - 1].x,
        endZ: pts[pts.length - 1].z,
        width: 7,
      };
    }
  }

  // 3. Roads (drivable highways)
  const DRIVABLE = new Set([
    'primary',
    'primary_link',
    'secondary',
    'secondary_link',
    'tertiary',
    'tertiary_link',
    'unclassified',
    'residential',
    'service',
  ]);
  const PAVED = new Set(['primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
  const ROAD_WIDTH = {
    primary: 14,
    primary_link: 11,
    secondary: 12,
    secondary_link: 10,
    tertiary: 11,
    tertiary_link: 9,
    unclassified: 9,
    residential: 8.5,
    service: 6.5,
  };

  const roads = [];
  const residentialSegments = [];
  let roadIdx = 0;

  for (const w of ways) {
    const hw = w.tags.highway;
    if (!hw || !DRIVABLE.has(hw)) continue;
    const rawPts = w.nds
      .map((id) => nodes.get(id))
      .filter(Boolean)
      .map((n) => toXZ(n.lat, n.lon));
    if (rawPts.length < 2) continue;
    const simp = douglasPeucker(rawPts, 3.0);
    const name = w.tags.name || (hw === 'primary' ? 'Carr. 100 / Av. Mar de Cortés' : `Calle ${hw}`);
    const width = ROAD_WIDTH[hw] ?? 8.5;
    const paved = PAVED.has(hw) || w.tags.surface === 'asphalt' || w.tags.surface === 'paved' || /miramar|pacífico|cortés|tuxpan/i.test(name);

    for (let i = 0; i < simp.length - 1; i++) {
      const a = simp[i];
      const b = simp[i + 1];
      if (
        (Math.abs(a.x) > CLIP_X && Math.abs(b.x) > CLIP_X) ||
        (Math.abs(a.z) > CLIP_Z && Math.abs(b.z) > CLIP_Z)
      ) {
        continue;
      }
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 4) continue;
      const seg = {
        id: `osm_r_${roadIdx++}`,
        name,
        start: a,
        end: b,
        width,
        paved,
      };
      roads.push(seg);
      if (hw === 'residential' || hw === 'tertiary' || hw === 'unclassified') {
        residentialSegments.push(seg);
      }
    }
  }

  // 4. Parks, plazas & sports fields
  const PARK_LEISURE = new Set(['park', 'pitch', 'sports_centre', 'water_park', 'playground', 'garden']);
  const parks = [];
  let parkIdx = 0;
  for (const w of ways) {
    const leis = w.tags.leisure;
    const isPlaza = w.tags.amenity === 'plaza';
    if (!PARK_LEISURE.has(leis) && !isPlaza) continue;
    const pts = w.nds
      .map((id) => nodes.get(id))
      .filter(Boolean)
      .map((n) => toXZ(n.lat, n.lon));
    if (pts.length < 3) continue;
    const obb = computeObb(pts);
    if (!obb) continue;
    if (Math.abs(obb.x) > CLIP_X || Math.abs(obb.z) > CLIP_Z) continue;
    const kind =
      leis === 'water_park'
        ? 'water_park'
        : leis === 'pitch' || leis === 'sports_centre'
          ? 'sports'
          : 'park';
    parks.push({
      id: `park_${parkIdx++}`,
      name: w.tags.name || (isPlaza ? 'Plaza' : kind === 'sports' ? 'Cancha Deportiva' : 'Parque'),
      kind,
      colonia: classifyColonia(obb.x, obb.z),
      x: obb.x,
      z: obb.z,
      w: obb.w,
      d: obb.d,
      yaw: obb.yaw,
      polygon: douglasPeucker(pts, 1.5),
    });
  }

  // 5. Buildings from OSM ways
  const COMMERCIAL_TYPES = new Set(['retail', 'commercial', 'hotel', 'industrial', 'office', 'supermarket', 'warehouse', 'kiosk']);
  const CIVIC_TYPES = new Set(['school', 'university', 'hospital', 'church', 'chapel', 'fire_station', 'public']);

  // Collect named POI nodes so we can attach labels to nearby buildings
  const namedPoiNodes = taggedNodes
    .filter((n) => n.tags.name && (n.tags.shop || n.tags.amenity || n.tags.tourism))
    .map((n) => ({ ...toXZ(n.lat, n.lon), name: n.tags.name, tags: n.tags }));

  const buildings = [];
  let bIdx = 0;

  for (const w of ways) {
    if (!w.tags.building) continue;
    const pts = w.nds
      .map((id) => nodes.get(id))
      .filter(Boolean)
      .map((n) => toXZ(n.lat, n.lon));
    if (pts.length < 3) continue;
    const obb = computeObb(pts);
    if (!obb) continue;
    if (Math.abs(obb.x) > CLIP_X || Math.abs(obb.z) > CLIP_Z) continue;
    if (!pointInPolygon(obb.x, obb.z, landPolygon)) continue;

    const btype = w.tags.building;
    const isComm =
      COMMERCIAL_TYPES.has(btype) ||
      Boolean(w.tags.shop) ||
      Boolean(w.tags.tourism) ||
      ['restaurant', 'cafe', 'fast_food', 'pharmacy', 'fuel', 'bank', 'ice_cream', 'bar', 'marketplace'].includes(w.tags.amenity);
    const isCivic =
      CIVIC_TYPES.has(btype) ||
      ['school', 'police', 'fire_station', 'clinic', 'hospital', 'place_of_worship', 'post_office', 'community_centre', 'theatre'].includes(w.tags.amenity);

    let category = isComm ? 'commercial' : isCivic ? 'civic' : 'house';
    let label = w.tags.name;

    // Attach nearby named POI node within 14m if unnamed
    if (!label) {
      for (const poi of namedPoiNodes) {
        if (Math.hypot(poi.x - obb.x, poi.z - obb.z) < 14) {
          label = poi.name;
          if (poi.tags.shop || poi.tags.tourism || poi.tags.amenity === 'pharmacy' || poi.tags.amenity === 'restaurant') {
            category = 'commercial';
          }
          break;
        }
      }
    }

    const r = seededHash(`osm_${w.id}`);
    const isChurch = btype === 'church' || btype === 'chapel' || w.tags.amenity === 'place_of_worship';
    const style = isChurch
      ? 'church'
      : category === 'commercial'
        ? 'commercial'
        : r < 0.35
          ? 'block'
          : r < 0.65
            ? 'stucco'
            : 'terracotta';

    const osmLevels = Number.parseInt(w.tags['building:levels'] ?? '', 10);
    const osmHeight = Number.parseFloat(w.tags.height ?? '');
    const h = isChurch
      ? 6.5
      : Number.isFinite(osmHeight) && osmHeight > 0
        ? round2(osmHeight)
        : Number.isFinite(osmLevels) && osmLevels > 0
          ? round2(osmLevels * 3.2 + 0.6)
          : category === 'commercial'
            ? round2(4.4 + r * 2.2)
            : category === 'civic'
              ? round2(5.0 + r * 2.5)
              : round2(3.4 + r * 2.4);

    const colorHex =
      category === 'commercial'
        ? COMM_COLORS[Math.floor(r * COMM_COLORS.length)]
        : HOUSE_COLORS[Math.floor(r * HOUSE_COLORS.length)];
    const trimHex =
      category === 'commercial'
        ? COMM_TRIMS[Math.floor(r * COMM_TRIMS.length)]
        : HOUSE_TRIMS[Math.floor(r * HOUSE_TRIMS.length)];

    buildings.push({
      id: `osm_b_${bIdx++}`,
      x: obb.x,
      z: obb.z,
      w: obb.w,
      h,
      d: obb.d,
      yaw: obb.yaw,
      category,
      style,
      colorHex,
      trimHex,
      colonia: classifyColonia(obb.x, obb.z),
      source: 'osm',
      ...(label ? { label: label.slice(0, 26) } : {}),
    });
  }

  // 6. Ensure featured Google Maps screenshot POIs are present with exact labels
  const FEATURED_POIS = [
    { id: 'poi_posada_del_mar', label: 'POSADA DEL MAR', lat: 28.8312, lon: -111.9558, w: 22, h: 6.2, d: 14, yaw: 0.72 },
    { id: 'poi_playa_hotel', label: 'PLAYA HOTEL', lat: 28.8295, lon: -111.9532, w: 20, h: 6.5, d: 14, yaw: 0.72 },
    { id: 'poi_aroma_caffe', label: 'AROMA Y CAFFE KINO', lat: 28.8286, lon: -111.9438, w: 12, h: 4.6, d: 9, yaw: 0 },
    { id: 'poi_luigis_pizza', label: "LUIGI'S PIZZA", lat: 28.8266, lon: -111.9447, w: 12, h: 4.5, d: 9, yaw: -0.78 },
    { id: 'poi_brisa_del_mar', label: 'REST. BRISA DEL MAR', lat: 28.8235, lon: -111.9465, w: 15, h: 4.8, d: 10, yaw: -0.78 },
    { id: 'poi_mariscos_bahia', label: 'MARISCOS BAHIA', lat: 28.8178, lon: -111.9378, w: 16, h: 4.8, d: 10, yaw: -0.78 },
  ];

  for (const fp of FEATURED_POIS) {
    const pos = toXZ(fp.lat, fp.lon);
    const existing = buildings.find((b) => Math.hypot(b.x - pos.x, b.z - pos.z) < 28);
    if (existing) {
      existing.label = fp.label;
      existing.category = 'commercial';
      existing.style = 'commercial';
      existing.trimHex = 0xc62828;
    } else if (pointInPolygon(pos.x, pos.z, landPolygon)) {
      buildings.push({
        id: fp.id,
        x: pos.x,
        z: pos.z,
        w: fp.w,
        h: fp.h,
        d: fp.d,
        yaw: fp.yaw,
        category: 'commercial',
        style: 'commercial',
        colorHex: 0xf8f3eb,
        trimHex: 0xc62828,
        colonia: classifyColonia(pos.x, pos.z),
        source: 'osm',
        label: fp.label,
      });
    }
  }

  // 6b. Deduplicate/prune overlapping OSM buildings (SAT OBB-vs-OBB, named POIs win)
  //     and shrink/clear any building edge invading a road surface.
  function obbCorners(b, pad = 0.35) {
    const hw = b.w * 0.5 + pad;
    const hd = b.d * 0.5 + pad;
    const cos = Math.cos(b.yaw);
    const sin = Math.sin(b.yaw);
    return [
      { x: b.x + hw * cos + hd * sin, z: b.z - hw * sin + hd * cos },
      { x: b.x - hw * cos + hd * sin, z: b.z + hw * sin + hd * cos },
      { x: b.x - hw * cos - hd * sin, z: b.z + hw * sin - hd * cos },
      { x: b.x + hw * cos - hd * sin, z: b.z - hw * sin - hd * cos },
    ];
  }
  function obbsOverlap(a, b) {
    const maxDist = Math.hypot(a.w, a.d) * 0.5 + Math.hypot(b.w, b.d) * 0.5 + 1.0;
    if (Math.hypot(a.x - b.x, a.z - b.z) > maxDist) return false;
    const ca = obbCorners(a, 0.25);
    const cb = obbCorners(b, 0.25);
    const axes = [
      { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) },
      { x: Math.sin(a.yaw), z: Math.cos(a.yaw) },
      { x: Math.cos(b.yaw), z: -Math.sin(b.yaw) },
      { x: Math.sin(b.yaw), z: Math.cos(b.yaw) },
    ];
    for (const ax of axes) {
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (const p of ca) {
        const pr = p.x * ax.x + p.z * ax.z;
        if (pr < minA) minA = pr;
        if (pr > maxA) maxA = pr;
      }
      for (const p of cb) {
        const pr = p.x * ax.x + p.z * ax.z;
        if (pr < minB) minB = pr;
        if (pr > maxB) maxB = pr;
      }
      if (maxA < minB || maxB < minA) return false;
    }
    return true;
  }

  // Sort so named commercial/civic buildings are kept first
  buildings.sort((a, b) => (b.label ? 1 : 0) - (a.label ? 1 : 0));
  const cleanOsm = [];
  for (const b of buildings) {
    // Check road clearance for unnamed buildings; for named ones, shrink slightly if touching a road
    let minRoadClear = Infinity;
    for (const rd of roads) {
      const d = distToSegment(b.x, b.z, rd.start.x, rd.start.z, rd.end.x, rd.end.z) - rd.width * 0.5;
      if (d < minRoadClear) minRoadClear = d;
    }
    const maxHalf = Math.max(b.w, b.d) * 0.5;
    if (minRoadClear < maxHalf + 0.5) {
      if (!b.label && minRoadClear < 3.0) continue;
      if (minRoadClear > 2.5) {
        const scale = Math.max(0.65, (minRoadClear - 0.5) / maxHalf);
        b.w = round2(Math.max(4.5, b.w * scale));
        b.d = round2(Math.max(4.5, b.d * scale));
      }
    }
    if (cleanOsm.some((other) => obbsOverlap(b, other))) {
      continue;
    }
    cleanOsm.push(b);
  }
  buildings.length = 0;
  buildings.push(...cleanOsm);

  // 7. Deterministic residential block infill along mapped residential streets
  //    Fills unmapped lots in Colisio, Las Fuentes, Artesanos, Centro without overlapping roads, parks, water, or OSM buildings.
  const CELL = 25;
  const occGrid = new Map();
  function addOcc(x, z, r) {
    const cx = Math.floor(x / CELL);
    const cz = Math.floor(z / CELL);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        let list = occGrid.get(key);
        if (!list) {
          list = [];
          occGrid.set(key, list);
        }
        list.push({ x, z, r });
      }
    }
  }
  function isOccupied(x, z, r) {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const list = occGrid.get(key);
    if (!list) return false;
    for (const o of list) {
      const minD = o.r + r;
      const dx = x - o.x;
      const dz = z - o.z;
      if (dx * dx + dz * dz < minD * minD) return true;
    }
    return false;
  }

  for (const b of buildings) {
    addOcc(b.x, b.z, Math.hypot(b.w, b.d) * 0.5 + 2.0);
  }

  let infillIdx = 0;
  for (const seg of residentialSegments) {
    const dx = seg.end.x - seg.start.x;
    const dz = seg.end.z - seg.start.z;
    const len = Math.hypot(dx, dz);
    if (len < 22) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const yaw = round3(-Math.atan2(dz, dx));

    for (let dist = 14; dist <= len - 14; dist += 18) {
      for (const side of [-1, 1]) {
        const setback = seg.width * 0.5 + 8.5;
        const cx = round2(seg.start.x + ux * dist + nx * side * setback);
        const cz = round2(seg.start.z + uz * dist + nz * side * setback);
        if (Math.abs(cx) > CLIP_X - 20 || Math.abs(cz) > CLIP_Z - 20) continue;
        if (!pointInPolygon(cx, cz, landPolygon)) continue;

        const r = seededHash(`infill_${seg.id}_${dist}_${side}`);
        const w = round2(8.5 + r * 3.5);
        const d = round2(7.0 + r * 2.5);
        const rad = Math.hypot(w, d) * 0.5 + 2.0;

        if (isOccupied(cx, cz, rad)) continue;

        // Clear of all parks
        let inPark = false;
        for (const p of parks) {
          if (Math.hypot(cx - p.x, cz - p.z) < Math.hypot(p.w, p.d) * 0.55 + rad) {
            inPark = true;
            break;
          }
        }
        if (inPark) continue;

        // Clear of all roads
        let onRoad = false;
        for (const rd of roads) {
          if (distToSegment(cx, cz, rd.start.x, rd.start.z, rd.end.x, rd.end.z) < rd.width * 0.5 + Math.max(w, d) * 0.55 + 1.5) {
            onRoad = true;
            break;
          }
        }
        if (onRoad) continue;

        addOcc(cx, cz, rad);
        const style = r < 0.35 ? 'block' : r < 0.7 ? 'stucco' : 'terracotta';
        buildings.push({
          id: `inf_h_${infillIdx++}`,
          x: cx,
          z: cz,
          w,
          h: round2(3.5 + r * 1.8),
          d,
          yaw,
          category: 'house',
          style,
          colorHex: HOUSE_COLORS[Math.floor(r * HOUSE_COLORS.length)],
          trimHex: HOUSE_TRIMS[Math.floor(r * HOUSE_TRIMS.length)],
          colonia: classifyColonia(cx, cz),
          source: 'infill',
        });
      }
    }
  }

  // 8. Compute exact census
  const byColonia = {};
  for (const col of ['Kino Nuevo', 'Colisio', 'Artesanos', 'Alcatraz', 'Centro', 'Las Fuentes', 'La Cruz']) {
    byColonia[col] = { housesOsm: 0, housesInfill: 0, commercial: 0, civic: 0, parks: 0 };
  }
  for (const b of buildings) {
    const entry = byColonia[b.colonia] ?? (byColonia[b.colonia] = { housesOsm: 0, housesInfill: 0, commercial: 0, civic: 0, parks: 0 });
    if (b.category === 'house') {
      if (b.source === 'osm') entry.housesOsm++;
      else entry.housesInfill++;
    } else if (b.category === 'commercial') {
      entry.commercial++;
    } else {
      entry.civic++;
    }
  }
  for (const p of parks) {
    const entry = byColonia[p.colonia];
    if (entry) entry.parks++;
  }

  const census = {
    totalBuildings: buildings.length,
    housesOsm: buildings.filter((b) => b.category === 'house' && b.source === 'osm').length,
    housesInfill: buildings.filter((b) => b.category === 'house' && b.source === 'infill').length,
    housesTotal: buildings.filter((b) => b.category === 'house').length,
    commercialTotal: buildings.filter((b) => b.category === 'commercial').length,
    civicTotal: buildings.filter((b) => b.category === 'civic').length,
    parksTotal: parks.length,
    roadsTotal: roads.length,
    byColonia,
  };

  // 9. Emit JSON data + typed TypeScript wrapper (avoids TS2590 on 3,397-item array literals)
  const OUT_JSON_PATH = path.join(ROOT, 'src/config/maps/kinoBakedData.json');
  fs.writeFileSync(
    OUT_JSON_PATH,
    JSON.stringify({
      coastline: landPolygon,
      pier: pierSpec,
      roads,
      parks,
      buildings,
      census,
    }),
    'utf8',
  );

  const tsOut = `// AUTO-GENERATED by scripts/bakeKinoOsm.mjs from local OSM snapshot (100% offline).
// Projection origin: 28.825693, -111.939444 (1 unit = 1 real-world meter).

import type { ParkZone, Vec2 } from '../../types/game';
import rawData from './kinoBakedData.json';

export interface KinoBakedRoad {
  readonly id: string;
  readonly name: string;
  readonly start: Vec2;
  readonly end: Vec2;
  readonly width: number;
  readonly paved: boolean;
}

export interface KinoBakedBuilding {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly yaw: number;
  readonly category: 'house' | 'commercial' | 'civic';
  readonly style: 'stucco' | 'block' | 'terracotta' | 'church' | 'commercial';
  readonly colorHex: number;
  readonly trimHex: number;
  readonly colonia: string;
  readonly source: 'osm' | 'infill';
  readonly label?: string;
}

export interface KinoBakedPier {
  readonly startX: number;
  readonly startZ: number;
  readonly endX: number;
  readonly endZ: number;
  readonly width: number;
}

export interface KinoColoniaCensus {
  readonly housesOsm: number;
  readonly housesInfill: number;
  readonly commercial: number;
  readonly civic: number;
  readonly parks: number;
}

export interface KinoCensusSummary {
  readonly totalBuildings: number;
  readonly housesOsm: number;
  readonly housesInfill: number;
  readonly housesTotal: number;
  readonly commercialTotal: number;
  readonly civicTotal: number;
  readonly parksTotal: number;
  readonly roadsTotal: number;
  readonly byColonia: Readonly<Record<string, KinoColoniaCensus>>;
}

export const KINO_BAKED_COASTLINE: readonly Vec2[] = rawData.coastline as readonly Vec2[];

export const KINO_BAKED_PIER: KinoBakedPier = rawData.pier as KinoBakedPier;

export const KINO_BAKED_ROADS: readonly KinoBakedRoad[] = rawData.roads as readonly KinoBakedRoad[];

export const KINO_BAKED_PARKS: readonly ParkZone[] = rawData.parks as readonly ParkZone[];

export const KINO_BAKED_BUILDINGS: readonly KinoBakedBuilding[] =
  rawData.buildings as unknown as readonly KinoBakedBuilding[];

export const KINO_CENSUS: KinoCensusSummary = rawData.census as KinoCensusSummary;
`;

  fs.writeFileSync(OUT_TS_PATH, tsOut, 'utf8');

  // 10. Emit human-readable census report
  const namedCommercial = buildings
    .filter((b) => b.category === 'commercial' && b.label)
    .map((b) => `- **${b.label}** (${b.colonia}) — \`(${b.x}, ${b.z})\``)
    .sort();

  const md = `# Bahía de Kino — 1:1 Urban Census Report

> Generated offline from OpenStreetMap snapshot (\`scripts/data/kino_osm.xml\`) centered on \`28.825693, -111.939444\` at **1:1 real-world scale (1 unit = 1 meter)**.

## Summary Totals

| Category | Count |
|---|---:|
| **Houses (OSM real footprints)** | ${census.housesOsm} |
| **Houses (Deterministic block infill)** | ${census.housesInfill} |
| **Total Houses** | **${census.housesTotal}** |
| **Commercial Shops / Restaurants / Hotels** | **${census.commercialTotal}** |
| **Civic / Public (Schools, Churches, Police, Clinic)** | **${census.civicTotal}** |
| **Total Buildings** | **${census.totalBuildings}** |
| **Parks, Plazas & Sports Fields** | **${census.parksTotal}** |
| **Road Segments** | **${census.roadsTotal}** |

## Breakdown by Colonia

| Colonia | Houses (OSM) | Houses (Infill) | Commercial | Civic | Parks |
|---|---:|---:|---:|---:|---:|
${Object.entries(byColonia)
  .map(([col, c]) => `| ${col} | ${c.housesOsm} | ${c.housesInfill} | ${c.commercial} | ${c.civic} | ${c.parks} |`)
  .join('\n')}

## Parks, Plazas & Sports Fields (${parks.length})

${parks.map((p) => `- **${p.name}** (${p.kind}, ${p.colonia}) — \`(${p.x}, ${p.z})\`, \`${p.w}m × ${p.d}m\``).join('\n')}

## Named Commercial Shops & Hospitality (${namedCommercial.length})

${namedCommercial.join('\n')}
`;

  fs.writeFileSync(OUT_CENSUS_MD, md, 'utf8');

  console.log('Baked KINO 1:1 data successfully!');
  console.log(JSON.stringify(census, null, 2));
}

main();
