/**
 * Orbital City generator (pure, Three.js-free).
 *
 * Seeds a cube-sphere grid over the mini planet (3x3 km, r = 846 m), assigns one
 * of 8 biomes per cell (latitude caps + longitude sectors + noise along borders)
 * and fills each cell with deterministic buildings, trees, NPC spawns and ships.
 * The 3D layer projects the tangent offsets onto the sphere.
 */

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type OrbitalBiomeId =
  | 'neon'
  | 'jungle'
  | 'water'
  | 'gardens'
  | 'spaceport'
  | 'dunes'
  | 'frozen'
  | 'undercity';

export interface OrbitalBiome {
  readonly id: OrbitalBiomeId;
  readonly nameEs: string;
  readonly groundHex: number;
  readonly buildingHex: number;
  readonly accentHex: number;
  readonly neonHex: number;
  readonly minHeight: number;
  readonly maxHeight: number;
  readonly density: number;
  readonly treeChance: number;
}

export const ORBITAL_BIOMES: readonly OrbitalBiome[] = [
  { id: 'neon', nameEs: 'Centro de neón', groundHex: 0x2b2733, buildingHex: 0x4a4258, accentHex: 0xff2e93, neonHex: 0x00f0ff, minHeight: 14, maxHeight: 64, density: 0.85, treeChance: 0.05 },
  { id: 'jungle', nameEs: 'Domo de selva hidropónica', groundHex: 0x1f4d2a, buildingHex: 0x3d6b3f, accentHex: 0x8bc34a, neonHex: 0x7cffb2, minHeight: 8, maxHeight: 34, density: 0.45, treeChance: 0.6 },
  { id: 'water', nameEs: 'Reservorio de agua', groundHex: 0x1b4a63, buildingHex: 0x3d7089, accentHex: 0x4fc3f7, neonHex: 0x40e0ff, minHeight: 6, maxHeight: 30, density: 0.4, treeChance: 0.15 },
  { id: 'gardens', nameEs: 'Jardines elevados', groundHex: 0x35502e, buildingHex: 0x5f7a52, accentHex: 0xc5e1a4, neonHex: 0xa8ff8f, minHeight: 10, maxHeight: 44, density: 0.5, treeChance: 0.5 },
  { id: 'spaceport', nameEs: 'Puerto espacial industrial', groundHex: 0x3b3a38, buildingHex: 0x6b665e, accentHex: 0xffb300, neonHex: 0xffd54f, minHeight: 12, maxHeight: 52, density: 0.65, treeChance: 0.02 },
  { id: 'dunes', nameEs: 'Desierto de droides', groundHex: 0x8a6a3f, buildingHex: 0xa88453, accentHex: 0xe0b96b, neonHex: 0xffe082, minHeight: 4, maxHeight: 20, density: 0.25, treeChance: 0.08 },
  { id: 'frozen', nameEs: 'Sector congelado', groundHex: 0x9fb6c6, buildingHex: 0xc4d4e0, accentHex: 0x82e9ff, neonHex: 0x9ffcff, minHeight: 8, maxHeight: 38, density: 0.45, treeChance: 0.05 },
  { id: 'undercity', nameEs: 'Sub-ciudad', groundHex: 0x211d24, buildingHex: 0x3a3140, accentHex: 0xb388ff, neonHex: 0xff8a65, minHeight: 16, maxHeight: 70, density: 0.8, treeChance: 0.02 },
];

export const ORBITAL_RADIUS_METERS = 846;

/**
 * Vertical offset of each biome's ground level relative to the base sphere.
 * This is the first cut of the sublevels: the undercity sinks into the planet,
 * the hydroponic dome and gardens rise above the street level.
 */
export const ORBITAL_GROUND_OFFSETS: Readonly<Record<OrbitalBiomeId, number>> = {
  neon: 0,
  jungle: 8,
  water: -6,
  gardens: 6,
  spaceport: 0,
  dunes: 4,
  frozen: 2,
  undercity: -30,
};

/** Ground offset (meters) at a world direction. */
export function groundOffsetAt(direction: Vec3): number {
  return ORBITAL_GROUND_OFFSETS[biomeForDirection(direction)];
}

// --- Sublevels -------------------------------------------------------------

/** Depth of the sub-level floor below the local surface. */
export const ORBITAL_SUBLEVEL_DEPTH = 60;
/** Radius of the lower shell (below the base sphere radius). */
export const ORBITAL_SUBLEVEL_FLOOR = 90;
/** Radius (meters on the surface) of the shafts that connect both levels. */
export const ORBITAL_SHAFT_RADIUS = 16;

export interface OrbitalShaft {
  /** Unit direction of the shaft on the sphere. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Deterministic, evenly spread shafts (Fibonacci sphere). */
export function generateOrbitalShafts(count = 8): readonly OrbitalShaft[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const shafts: OrbitalShaft[] = [];
  for (let i = 0; i < count; i += 1) {
    const y = count === 1 ? 0 : 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    shafts.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return shafts;
}

export type OrbitalLayer = 'surface' | 'undercity';

export interface SublevelResolution {
  readonly layer: OrbitalLayer;
  readonly ground: number;
  readonly inShaft: boolean;
}

export interface SublevelQuery {
  readonly elevation: number;
  readonly verticalVelocity: number;
  readonly layer: OrbitalLayer;
}

/**
 * Two-layer ground rule: walking into a shaft drops the ground to the
 * sub-level floor (you fall in); from below, rising inside a shaft back to the
 * surface hands the ground back to the surface level. Rising is required so
 * the drop and the exit rules do not fight at street level.
 */
export function resolveSublevelGround(
  direction: Vec3,
  query: SublevelQuery,
  shafts: readonly OrbitalShaft[],
  surfaceGround: number,
  radius = ORBITAL_RADIUS_METERS,
): SublevelResolution {
  const dir = normalize(direction);
  const inShaft = shafts.some((shaft) => {
    const dot = Math.max(-1, Math.min(1, dir.x * shaft.x + dir.y * shaft.y + dir.z * shaft.z));
    return Math.acos(dot) * radius <= ORBITAL_SHAFT_RADIUS;
  });
  const lowerGround = surfaceGround - ORBITAL_SUBLEVEL_DEPTH;

  if (query.layer === 'surface') {
    if (inShaft && query.elevation <= surfaceGround + 0.5) {
      return { layer: 'undercity', ground: lowerGround, inShaft };
    }
    return { layer: 'surface', ground: surfaceGround, inShaft };
  }
  if (inShaft && query.verticalVelocity > 0 && query.elevation >= surfaceGround - 20) {
    return { layer: 'surface', ground: surfaceGround, inShaft };
  }
  return { layer: 'undercity', ground: lowerGround, inShaft };
}

export interface OrbitalBuilding {
  /** Tangent offset from the cell centre, in meters. */
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly colorHex: number;
  readonly neonHex: number | null;
}

export interface OrbitalNpcSpawn {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

export interface OrbitalShipLane {
  /** Great-circle plane normal (unit vector). */
  readonly axis: Vec3;
  readonly altitude: number;
  readonly speedRadPerSec: number;
  readonly phase: number;
  readonly colorHex: number;
}

export interface OrbitalCell {
  readonly id: string;
  readonly center: Vec3;
  readonly biome: OrbitalBiomeId;
  readonly buildings: readonly OrbitalBuilding[];
  readonly treeCount: number;
  readonly npcSpawns: readonly OrbitalNpcSpawn[];
}

export interface OrbitalCity {
  readonly radiusMeters: number;
  readonly cellSizeMeters: number;
  readonly cells: readonly OrbitalCell[];
  readonly shipLanes: readonly OrbitalShipLane[];
  readonly shafts: readonly OrbitalShaft[];
}

export function biomeById(id: OrbitalBiomeId): OrbitalBiome {
  const biome = ORBITAL_BIOMES.find((entry) => entry.id === id);
  if (!biome) {
    throw new Error(`unknown orbital biome: ${id}`);
  }
  return biome;
}

function hash32(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Latitude caps (frozen north / undercity south) plus six 60° longitude sectors. */
export function biomeForDirection(dir: Vec3): OrbitalBiomeId {
  const unit = normalize(dir);
  const lat = Math.asin(Math.max(-1, Math.min(1, unit.y)));
  if (lat > (55 * Math.PI) / 180) {
    return 'frozen';
  }
  if (lat < (-55 * Math.PI) / 180) {
    return 'undercity';
  }
  const lon = Math.atan2(unit.x, unit.z); // -PI..PI
  const sector = Math.floor(((lon + Math.PI) / (Math.PI / 3)) % 6);
  const ring: readonly OrbitalBiomeId[] = ['neon', 'jungle', 'water', 'gardens', 'spaceport', 'dunes'];
  return ring[sector] ?? 'neon';
}

/** Cube-sphere direction for face f and grid coordinates u, v in [-1, 1]. */
export function cubeSphereDirection(face: number, u: number, v: number): Vec3 {
  switch (face) {
    case 0:
      return normalize({ x: 1, y: v, z: -u });
    case 1:
      return normalize({ x: -1, y: v, z: u });
    case 2:
      return normalize({ x: u, y: 1, z: -v });
    case 3:
      return normalize({ x: u, y: -1, z: v });
    case 4:
      return normalize({ x: u, y: v, z: 1 });
    default:
      return normalize({ x: -u, y: v, z: -1 });
  }
}

export interface GenerateOptions {
  readonly seed?: string;
  readonly cellsPerFace?: number;
}

/**
 * Generates the whole city deterministically: the same seed always produces the
 * same cells, buildings, trees, NPC spawns and ship lanes.
 */
export function generateOrbitalCity(options: GenerateOptions = {}): OrbitalCity {
  const seed = options.seed ?? 'kino-vice-orbital';
  const perFace = options.cellsPerFace ?? 16;
  const radius = ORBITAL_RADIUS_METERS;
  // 6 faces x perFace^2 cells cover the whole sphere.
  const cellSize = Math.sqrt((4 * Math.PI * radius * radius) / (6 * perFace * perFace));
  const cells: OrbitalCell[] = [];

  for (let face = 0; face < 6; face += 1) {
    for (let iy = 0; iy < perFace; iy += 1) {
      for (let ix = 0; ix < perFace; ix += 1) {
        const u = -1 + ((ix + 0.5) / perFace) * 2;
        const v = -1 + ((iy + 0.5) / perFace) * 2;
        const center = cubeSphereDirection(face, u, v);
        const id = `f${face}_${ix}_${iy}`;
        const rng = mulberry32(hash32(`${seed}:${id}`));
        const biome = biomeById(biomeForDirection(center));

        // Buildings: density controls how many of the 4 slots are filled.
        const buildings: OrbitalBuilding[] = [];
        const slots = 4;
        for (let slot = 0; slot < slots; slot += 1) {
          if (rng() > biome.density) {
            continue;
          }
          const h = biome.minHeight + rng() * (biome.maxHeight - biome.minHeight);
          const maxW = cellSize * 0.32;
          const w = maxW * (0.5 + rng() * 0.5);
          const d = maxW * (0.5 + rng() * 0.5);
          const spread = cellSize * 0.26;
          buildings.push({
            x: (rng() * 2 - 1) * spread,
            z: (rng() * 2 - 1) * spread,
            w,
            d,
            h,
            colorHex: rng() > 0.72 ? biome.accentHex : biome.buildingHex,
            neonHex: rng() > 0.62 ? biome.neonHex : null,
          });
        }

        const treeCount = rng() < biome.treeChance ? 1 + Math.floor(rng() * 3) : 0;
        const npcSpawns: OrbitalNpcSpawn[] = [];
        const npcCount = Math.floor(rng() * 3);
        for (let n = 0; n < npcCount; n += 1) {
          npcSpawns.push({
            x: (rng() * 2 - 1) * cellSize * 0.4,
            z: (rng() * 2 - 1) * cellSize * 0.4,
            yaw: rng() * Math.PI * 2,
          });
        }

        cells.push({ id, center, biome: biome.id, buildings, treeCount, npcSpawns });
      }
    }
  }

  // Aerial traffic: ships circle the planet on great circles at several altitudes.
  const shipRng = mulberry32(hash32(`${seed}:ships`));
  const shipLanes: OrbitalShipLane[] = [];
  for (let lane = 0; lane < 12; lane += 1) {
    const axis = normalize({ x: shipRng() * 2 - 1, y: shipRng() * 2 - 1, z: shipRng() * 2 - 1 });
    shipLanes.push({
      axis,
      altitude: 25 + shipRng() * 140,
      speedRadPerSec: 0.02 + shipRng() * 0.05,
      phase: shipRng() * Math.PI * 2,
      colorHex: [0x00f0ff, 0xff2e93, 0xffd54f, 0x9dff6b][lane % 4]!,
    });
  }

  return { radiusMeters: radius, cellSizeMeters: cellSize, cells, shipLanes, shafts: generateOrbitalShafts() };
}

/** Biome under a world direction (used by the HUD and the ground colours). */
export function orbitalBiomeAt(direction: Vec3): OrbitalBiome {
  return biomeById(biomeForDirection(direction));
}

export function orbitalDirectionDot(a: Vec3, b: Vec3): number {
  return dot(a, b);
}
