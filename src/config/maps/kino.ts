import type {
  AabbCollider,
  GarageConfig,
  ParkZone,
  PlayerCarKind,
  RoadblockZone,
  RoadSegment,
  Vec2,
  WorldMapConfig,
} from '../../types/game';
import {
  KINO_BAKED_BUILDINGS,
  KINO_BAKED_COASTLINE,
  KINO_BAKED_PARKS,
  KINO_BAKED_PIER,
  KINO_BAKED_ROADS,
  KINO_CENSUS,
  type KinoBakedBuilding,
} from './kinoBakedData';
import {
  HERMOSILLO_BAKED_BUILDINGS,
  HERMOSILLO_BAKED_PARKS,
  HERMOSILLO_BAKED_ROADS,
  type HermosilloBakedBuilding,
  type HermosilloBakedRoad,
} from './hermosilloBakedData';
import {
  CDMX_BAKED_BUILDINGS,
  CDMX_BAKED_PARKS,
  CDMX_BAKED_ROADS,
  type CdmxBakedBuilding,
  type CdmxBakedRoad,
} from './cdmxBakedData';

/**
 * 1-to-1 real-world meter map of Bahía de Kino (1 unit = 1 meter),
 * centered on 28.825693, -111.939444 (Kino Nuevo, Colisio, Artesanos, Alcatraz, Centro, Las Fuentes, La Cruz).
 * 100% offline: all geodata is baked into kinoBakedData.ts at build time.
 */
export const KINO_ZONE_HALF_SIZE = 1500;
/** The world is seamless and asymmetric: Kino in the west, the Costa in the middle, Hermosillo east, CDMX far east. */
export const KINO_WORLD_HALF_SIZE = 8000;
export const WORLD_HALF_SIZE = KINO_WORLD_HALF_SIZE;
export const HERMOSILLO_STATION = { x: 3040, z: 600 } as const;
export const CERRO_DE_LA_CAMPANA = { x: 4150, z: 1200, radius: 260, height: 60 } as const;
export const COSTA_CALLE_12 = { x: 2200, z: 600 } as const;
/** World offset of the real Hermosillo extract (pin 29.080337,-110.958532 at x=3500). */
export const HERMOSILLO_OFFSET = { x: 3500, z: 0 } as const;
/** World offset of the real CDMX centre extract (Zócalo 19.4326,-99.1332 at x=7000). */
export const CDMX_OFFSET = { x: 7000, z: 0 } as const;
export const SALT_TRAIN_LOOP_BOUNDS = { westX: -219, eastX: 3040, midZ: 560, radius: 40 } as const;
export const SALT_TRAIN_STATIONS = [  { id: 'terminal_kino', name: 'Terminal Kino Viejo', x: -219, z: 600 },
  { id: 'estacion_calle_12', name: 'Estación Calle 12', x: 2200, z: 600 },
  { id: 'estacion_central', name: 'Estación Central de Hermosillo', x: 3040, z: 600 },
] as const;
export { KINO_BAKED_PARKS, KINO_BAKED_PIER, KINO_CENSUS };

export const DEFAULT_GARAGE_CONFIG: GarageConfig = {
  carKind: 'renault4_turbo',
  paintHex: 0xc26d38,
  neonHex: 0x2b6cb0,
  avatar: 'tomas',
  outfit: 'norteno',
};

/** Every drivable car kind (garage catalog); starter cars are the free subset. */
export const PLAYER_CAR_KINDS: readonly PlayerCarKind[] = [
  'renault4_turbo',
  'spark_gt_turbo',
  'willys_v8',
  'banshee',
  'mazda_323_coupe',
  'renault_18_gtx',
  'chevrolet_sprint_turbo',
  'chevrolet_monza',
  'nissan_sentra_b13',
  'chevette_turbo',
  'renault_twingo',
  'yamaha_rx115',
  'yamaha_dt125',
];

/** Starter cars are free and owned from the beginning; the rest are bought in the garage. */
export const CAR_PRICES: Readonly<Record<PlayerCarKind, number>> = {
  renault4_turbo: 0,
  willys_v8: 0,
  spark_gt_turbo: 900,
  banshee: 4500,
  mazda_323_coupe: 1400,
  renault_18_gtx: 1600,
  chevrolet_sprint_turbo: 1800,
  chevrolet_monza: 2000,
  nissan_sentra_b13: 2200,
  chevette_turbo: 1500,
  renault_twingo: 1200,
  yamaha_rx115: 700,
  yamaha_dt125: 850,
};

export const STARTER_CAR_KINDS: readonly PlayerCarKind[] = ['renault4_turbo', 'willys_v8'];
export const ROADBLOCK_ZONES: readonly RoadblockZone[] = [];

export const KINO_LAND_POLYGON: readonly Vec2[] = KINO_BAKED_COASTLINE;

export type KinoBuildingSpec = KinoBakedBuilding;
export const KINO_BUILDING_SPECS: readonly KinoBuildingSpec[] = [
  ...KINO_BAKED_BUILDINGS,
  ...HERMOSILLO_BAKED_BUILDINGS.map(
    (b: HermosilloBakedBuilding): KinoBuildingSpec => ({
      ...b,
      x: b.x + HERMOSILLO_OFFSET.x,
      z: b.z + HERMOSILLO_OFFSET.z,
      colonia: `Hermosillo ${b.colonia}`,
    }),
  ),
  ...CDMX_BAKED_BUILDINGS.map(
    (b: CdmxBakedBuilding): KinoBuildingSpec => ({
      ...b,
      x: b.x + CDMX_OFFSET.x,
      z: b.z + CDMX_OFFSET.z,
      colonia: `CDMX ${b.colonia}`,
    }),
  ),
];

export function isPointOnKinoPier(x: number, z: number): boolean {
  const { startX, startZ, endX, endZ, width } = KINO_BAKED_PIER;
  const dx = endX - startX;
  const dz = endZ - startZ;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-4) return false;
  const t = ((x - startX) * dx + (z - startZ) * dz) / lenSq;
  if (t < -0.05 || t > 1.05) return false;
  const px = startX + t * dx;
  const pz = startZ + t * dz;
  return Math.hypot(x - px, z - pz) <= width * 0.65;
}

/**
 * Returns true if (x, z) is in the Mar de Cortés (SW of coastline),
 * excluding the walkable Muelle Bahía de Kino deck.
 */
export function isPointInRiver(x: number, z: number): boolean {
  if (isPointOnKinoPier(x, z)) {
    return false;
  }
  // East of the Kino coastline the region is inland Sonora (Costa + Hermosillo), not sea.
  // Outside the 3 km Kino square there is no sea either: the Costa and Hermosillo zones are inland.
  if (x > 1490 || z < -1490 || z > 1490) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = KINO_LAND_POLYGON.length - 1; i < KINO_LAND_POLYGON.length; j = i++) {
    const xi = KINO_LAND_POLYGON[i]!.x;
    const zi = KINO_LAND_POLYGON[i]!.z;
    const xj = KINO_LAND_POLYGON[j]!.x;
    const zj = KINO_LAND_POLYGON[j]!.z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) {
      inside = !inside;
    }
  }
  return !inside;
}

export function getDistrictAt(x: number, z: number): string {
  if (x > 2950) return 'Hermosillo Centro';
  if (x > 1450) return 'Costa Agrícola';
  if (x < -700) return 'Kino Nuevo';
  if (z < -170 && x < 280) return 'Colisio';
  if (x > 600 && z < 400) return 'Las Fuentes';
  if (x < -220 && z >= -170 && z < 450) return 'Alcatraz';
  if (z >= -170 && z < 120 && x >= -220 && x <= 320) return 'Artesanos';
  if (z >= 450) return 'La Cruz';
  return 'Centro';
}

export function isPointOnBridge(_x: number, _z: number): boolean {
  return false;
}

export function getTerrainElevation(x: number, z: number): number {
  return sonoraElevation(x, z);
}

export function getWalkableGroundHeight(x: number, z: number): number {
  return 0.015 + sonoraElevation(x, z);
}

/** Backdrop sierra north of the corridor (also walkable). */
export const SIERRA_NORTE_PEAKS = [
  { x: 2000, z: -1500, radius: 420, height: 38 },
  { x: 2450, z: -1700, radius: 380, height: 46 },
  { x: 2850, z: -1480, radius: 400, height: 34 },
] as const;

function gaussianHill(
  x: number,
  z: number,
  peak: { readonly x: number; readonly z: number; readonly radius: number; readonly height: number },
): number {
  const distance = Math.hypot(x - peak.x, z - peak.z);
  if (distance >= peak.radius) {
    return 0;
  }
  const t = 1 - distance / peak.radius;
  return peak.height * t * t * (3 - 2 * t);
}

/** Smooth cone for the Cerro de la Campana in Hermosillo. */
function cerroElevation(x: number, z: number): number {
  return gaussianHill(x, z, CERRO_DE_LA_CAMPANA);
}

/** Composed terrain: Hermosillo hill, northern sierra and coastal dunes. */
function sonoraElevation(x: number, z: number): number {
  let height = cerroElevation(x, z);
  for (const peak of SIERRA_NORTE_PEAKS) {
    height += gaussianHill(x, z, peak);
  }
  // Wind-blown dunes south of the cotton corridor, fading at both ends.
  if (x > 1500 && x < 2900 && z > 1050 && z < 1700) {
    const ridge = Math.sin(((z - 1050) / 650) * Math.PI);
    height += (Math.sin(x * 0.02) * 0.5 + 0.5) * 3.5 * Math.max(0, ridge);
  }
  return height;
}

// Player spawns on the open malecón approach, facing town so the chase camera stays clear of buildings
const KINO_DEFAULT_START = {
  playerSpawn: { x: -140, z: 545, heading: 2.4 },
  carSpawn: { x: -150, z: 550, heading: 2.4 },
  startInVehicle: false,
  initialWantedStars: 0 as const,
  defaultTimeOfDay: 'golden_hour' as const,
};

const KINO_DEFAULT_WAYPOINT = {
  id: 'kino_muelle',
  landmarkId: 'muelle_de_kino' as const,
  x: Math.round(KINO_BAKED_PIER.startX),
  z: Math.round(KINO_BAKED_PIER.startZ),
  radius: 18,
  district: 'Centro',
};

const BUILDING_COLLIDERS: readonly AabbCollider[] = KINO_BUILDING_SPECS.map((b) => {
  const halfW = b.w * 0.5;
  const halfD = b.d * 0.5;
  const cos = Math.abs(Math.cos(b.yaw));
  const sin = Math.abs(Math.sin(b.yaw));
  // Tight world-space AABB enclosing the rotated OBB (for spatial-hash indexing)
  const extX = halfW * cos + halfD * sin;
  const extZ = halfW * sin + halfD * cos;
  return {
    id: b.id,
    minX: b.x - extX,
    maxX: b.x + extX,
    minZ: b.z - extZ,
    maxZ: b.z + extZ,
    height: b.h,
    kind: 'building',
    colorHex: b.colorHex,
    accentHex: b.trimHex,
    ...(b.label ? { label: b.label } : {}),
    yaw: b.yaw,
    halfW,
    halfD,
  };
});

const REGIONAL_ROADS: readonly RoadSegment[] = [
  // Carretera 100: Bahía de Kino -> Hermosillo (paved / dirt / paved)
  { id: 'carretera_100_w', name: 'Carretera 100', start: { x: 1200, z: 800 }, end: { x: 2000, z: 800 }, width: 11 },
  { id: 'carretera_100_dirt', name: 'Carretera 100 (terracería)', start: { x: 2000, z: 800 }, end: { x: 2300, z: 800 }, width: 9 },
  { id: 'carretera_100_e', name: 'Carretera 100', start: { x: 2300, z: 800 }, end: { x: 2950, z: 800 }, width: 11 },
  // Real central-Hermosillo street network from the local OSM extract.
  ...HERMOSILLO_BAKED_ROADS.map(
    (road: HermosilloBakedRoad): RoadSegment => ({
      id: `hmo_${road.id}`,
      name: road.name,
      start: { x: road.start.x + HERMOSILLO_OFFSET.x, z: road.start.z + HERMOSILLO_OFFSET.z },
      end: { x: road.end.x + HERMOSILLO_OFFSET.x, z: road.end.z + HERMOSILLO_OFFSET.z },
      width: road.width,
    }),
  ),
  // Real CDMX centre street network from the local OSM extract.
  ...CDMX_BAKED_ROADS.map(
    (road: CdmxBakedRoad): RoadSegment => ({
      id: `cdmx_${road.id}`,
      name: road.name,
      start: { x: road.start.x + CDMX_OFFSET.x, z: road.start.z + CDMX_OFFSET.z },
      end: { x: road.end.x + CDMX_OFFSET.x, z: road.end.z + CDMX_OFFSET.z },
      width: road.width,
    }),
  ),
];

/** Real Hermosillo parks/plazas placed in world coordinates. */
const HERMOSILLO_WORLD_PARKS: readonly ParkZone[] = HERMOSILLO_BAKED_PARKS.map((park) => ({
  ...park,
  id: `hmo_${park.id}`,
  colonia: `Hermosillo ${park.colonia}`,
  x: park.x + HERMOSILLO_OFFSET.x,
  z: park.z + HERMOSILLO_OFFSET.z,
  polygon: park.polygon.map((pt) => ({
    x: pt.x + HERMOSILLO_OFFSET.x,
    z: pt.z + HERMOSILLO_OFFSET.z,
  })),
}));

/** Real CDMX centre parks/plazas placed in world coordinates. */
const CDMX_WORLD_PARKS: readonly ParkZone[] = CDMX_BAKED_PARKS.map((park) => ({
  ...park,
  id: `cdmx_${park.id}`,
  colonia: `CDMX ${park.colonia}`,
  x: park.x + CDMX_OFFSET.x,
  z: park.z + CDMX_OFFSET.z,
  polygon: park.polygon.map((pt) => ({
    x: pt.x + CDMX_OFFSET.x,
    z: pt.z + CDMX_OFFSET.z,
  })),
}));

export const KINO_MAP: WorldMapConfig = {
  id: 'kino',
  hasRiver: false,
  worldHalfSize: KINO_WORLD_HALF_SIZE,
  river: {
    id: 'mar_de_cortes',
    name: 'Mar de Cortés',
    minX: 9999,
    maxX: 9999,
    minZ: 9999,
    maxZ: 9999,
    waterLevel: -0.22,
    bridges: [],
  },
  landmarks: [
    {
      id: 'muelle_de_kino',
      name: 'Muelle Bahía de Kino',
      district: 'Centro',
      position: { x: Math.round(KINO_BAKED_PIER.startX), z: Math.round(KINO_BAKED_PIER.startZ) },
      elevation: 0,
      discoveryRadius: 30,
      colorHex: 0xc26d38,
      accentHex: 0x2b6cb0,
      footprintHalfX: 4,
      footprintHalfZ: 4,
    },
    {
      id: 'plaza_municipal',
      name: 'Plaza Municipal (Eusebio Kino)',
      district: 'Centro',
      position: { x: -11, z: 130 },
      elevation: 0,
      discoveryRadius: 32,
      colorHex: 0x3b7a3d,
      accentHex: 0xc9972c,
      footprintHalfX: 5,
      footprintHalfZ: 5,
    },
    {
      id: 'aroma_y_caffe',
      name: 'Aroma y Caffe Kino',
      district: 'Artesanos',
      position: { x: -425, z: -324 },
      elevation: 0,
      discoveryRadius: 28,
      colorHex: 0x7cb342,
      accentHex: 0x2e4a1c,
      footprintHalfX: 4,
      footprintHalfZ: 4,
    },
    {
      id: 'pizzeria_luigi',
      name: "Luigi's Pizza",
      district: 'Alcatraz',
      position: { x: -513, z: -101 },
      elevation: 0,
      discoveryRadius: 28,
      colorHex: 0xf5ecd9,
      accentHex: 0xb8522e,
      footprintHalfX: 4,
      footprintHalfZ: 4,
    },
    {
      id: 'campo_colisio',
      name: 'Campo de Beisbol / Futbol (Colisio)',
      district: 'Colisio',
      position: { x: -256, z: -422 },
      elevation: 0,
      discoveryRadius: 36,
      colorHex: 0x4b7f3f,
      accentHex: 0xf4ebd9,
      footprintHalfX: 6,
      footprintHalfZ: 6,
    },
    {
      id: 'playa_kino_nuevo',
      name: 'Playa Hotel (Kino Nuevo)',
      district: 'Kino Nuevo',
      position: { x: -1342, z: -424 },
      elevation: 0,
      discoveryRadius: 34,
      colorHex: 0xf8f3eb,
      accentHex: 0xd81b60,
      footprintHalfX: 5,
      footprintHalfZ: 5,
    },
    {
      id: 'estacion_central',
      name: 'Estación Central de Hermosillo',
      district: 'Hermosillo Centro',
      position: { x: HERMOSILLO_STATION.x, z: HERMOSILLO_STATION.z },
      elevation: 0,
      discoveryRadius: 40,
      colorHex: 0xc9972c,
      accentHex: 0x2f3e46,
      footprintHalfX: 6,
      footprintHalfZ: 6,
    },
    {
      id: 'estacion_calle_12',
      name: 'Estación Intermedia Calle 12',
      district: 'Costa Agrícola',
      position: { x: COSTA_CALLE_12.x, z: COSTA_CALLE_12.z },
      elevation: 0,
      discoveryRadius: 34,
      colorHex: 0x8b6343,
      accentHex: 0xe3cca6,
      footprintHalfX: 5,
      footprintHalfZ: 5,
    },
    {
      id: 'plaza_zaragoza',
      name: 'Plaza Zaragoza',
      district: 'Hermosillo Centro',
      position: { x: 3453, z: 586 },
      elevation: 0,
      discoveryRadius: 38,
      colorHex: 0xf5ecd9,
      accentHex: 0xb3282b,
      footprintHalfX: 6,
      footprintHalfZ: 6,
    },
    {
      id: 'cerro_campana',
      name: 'Cerro de la Campana',
      district: 'Hermosillo Norte',
      position: { x: CERRO_DE_LA_CAMPANA.x, z: CERRO_DE_LA_CAMPANA.z },
      elevation: CERRO_DE_LA_CAMPANA.height,
      discoveryRadius: 60,
      colorHex: 0xa67c52,
      accentHex: 0x4d7c4a,
      footprintHalfX: 8,
      footprintHalfZ: 8,
    },
  ],
  roads: [...KINO_BAKED_ROADS, ...REGIONAL_ROADS],
  parks: [...KINO_BAKED_PARKS, ...HERMOSILLO_WORLD_PARKS, ...CDMX_WORLD_PARKS],
  buildingColliders: BUILDING_COLLIDERS,
  propColliders: [
    // Isla Alcatraz far offshore in the Mar de Cortés
    { id: 'isla_alcatraz', minX: -1280, maxX: -1120, minZ: 780, maxZ: 940, height: 32, kind: 'prop', colorHex: 0x9b805c },
  ],
  playerStart: KINO_DEFAULT_START.playerSpawn,
  playerCarSpawn: KINO_DEFAULT_START.carSpawn,
  missionStarts: {
    sd_m01_tutorial: {
      playerSpawn: { x: 3090, z: 650, heading: Math.PI },
      carSpawn: { x: 3010, z: 640, heading: Math.PI / 2 },
      startInVehicle: false,
      initialWantedStars: 2 as const,
      maxWantedStars: 2 as const,
      defaultTimeOfDay: 'golden_hour' as const,
    },
    s1_m01_muelle: KINO_DEFAULT_START,
    s1_m02_corredor: KINO_DEFAULT_START,
    s1_m03_mina: KINO_DEFAULT_START,
    free_roam: KINO_DEFAULT_START,
  },
  missionWaypoints: {
    pickup: KINO_DEFAULT_WAYPOINT,
    escape: KINO_DEFAULT_WAYPOINT,
    finish: KINO_DEFAULT_WAYPOINT,
    hideout: KINO_DEFAULT_WAYPOINT,
    stage: KINO_DEFAULT_WAYPOINT,
    ringBridge: KINO_DEFAULT_WAYPOINT,
    ringPlaza: KINO_DEFAULT_WAYPOINT,
    rampEntry: KINO_DEFAULT_WAYPOINT,
    summit: KINO_DEFAULT_WAYPOINT,
    raceCheckpoints: [KINO_DEFAULT_WAYPOINT],
  },
  policeSpawns: [
    { x: -30, z: 110, heading: Math.PI / 2 },
    { x: -145, z: 480, heading: -Math.PI / 4 },
    { x: -380, z: -310, heading: 0 },
    { x: -220, z: -400, heading: Math.PI / 4 },
    { x: 650, z: -60, heading: Math.PI },
    { x: -500, z: -90, heading: -Math.PI / 2 },
    { x: 2200, z: 820, heading: 0 },
    { x: 3050, z: 560, heading: Math.PI / 2 },
    { x: 3500, z: 820, heading: -Math.PI / 2 },
  ],
  trafficRoutes: [
    {
      id: 'kino_carr_100_e',
      vehicleKind: 'taxi',
      speedMps: 14,
      colorHex: 0xd69e2e,
      waypoints: [{ x: -1100, z: -320 }, { x: 1100, z: -320 }],
    },
    {
      id: 'kino_carr_100_w',
      vehicleKind: 'renault4_turbo',
      speedMps: 13,
      colorHex: 0x2b6cb0,
      waypoints: [{ x: 1050, z: -312 }, { x: -1050, z: -312 }],
    },
    {
      id: 'kino_blvr_pacifico_1',
      vehicleKind: 'renault4_turbo',
      speedMps: 13,
      colorHex: 0xc26d38,
      waypoints: [{ x: -620, z: -780 }, { x: 180, z: -310 }],
    },
    {
      id: 'kino_blvr_pacifico_2',
      vehicleKind: 'willys_v8',
      speedMps: 12,
      colorHex: 0x5c6b57,
      waypoints: [{ x: 160, z: -320 }, { x: -600, z: -760 }],
    },
    {
      id: 'kino_av_miramar_1',
      vehicleKind: 'willys_v8',
      speedMps: 11,
      colorHex: 0x2b6cb0,
      waypoints: [{ x: -560, z: 180 }, { x: 240, z: 760 }],
    },
    {
      id: 'kino_av_miramar_2',
      vehicleKind: 'taxi',
      speedMps: 11,
      colorHex: 0xd69e2e,
      waypoints: [{ x: 220, z: 740 }, { x: -540, z: 170 }],
    },
    {
      id: 'kino_centro_loop_1',
      vehicleKind: 'renault4_turbo',
      speedMps: 10,
      colorHex: 0xc62828,
      waypoints: [{ x: -180, z: 480 }, { x: -20, z: 140 }, { x: 120, z: 260 }, { x: -60, z: 540 }],
    },
    {
      id: 'kino_centro_loop_2',
      vehicleKind: 'willys_v8',
      speedMps: 10,
      colorHex: 0x8b6343,
      waypoints: [{ x: -80, z: 60 }, { x: 140, z: -120 }, { x: 260, z: 80 }, { x: 40, z: 220 }],
    },
    {
      id: 'kino_alcatraz_1',
      vehicleKind: 'taxi',
      speedMps: 10.5,
      colorHex: 0xd69e2e,
      waypoints: [{ x: -520, z: -120 }, { x: -320, z: 140 }, { x: -480, z: 260 }, { x: -640, z: 40 }],
    },
    {
      id: 'kino_las_fuentes_1',
      vehicleKind: 'renault4_turbo',
      speedMps: 11,
      colorHex: 0x3b7a3d,
      waypoints: [{ x: 520, z: -260 }, { x: 780, z: -80 }, { x: 720, z: 160 }, { x: 480, z: 40 }],
    },
    {
      id: 'kino_colisio_1',
      vehicleKind: 'willys_v8',
      speedMps: 11,
      colorHex: 0xb8522e,
      waypoints: [{ x: -380, z: -440 }, { x: -120, z: -480 }, { x: -60, z: -340 }, { x: -340, z: -340 }],
    },
    {
      id: 'kino_lacruz_1',
      vehicleKind: 'taxi',
      speedMps: 11.5,
      colorHex: 0xd69e2e,
      waypoints: [{ x: 180, z: 620 }, { x: 560, z: 980 }, { x: 640, z: 1060 }, { x: 260, z: 700 }],
    },
    {
      id: 'regional_100_east',
      vehicleKind: 'willys_v8',
      speedMps: 14,
      colorHex: 0x5c6b57,
      waypoints: [{ x: 1300, z: 800 }, { x: 2900, z: 800 }],
    },
    {
      id: 'regional_100_west',
      vehicleKind: 'renault4_turbo',
      speedMps: 14,
      colorHex: 0xc26d38,
      waypoints: [{ x: 2850, z: 812 }, { x: 1350, z: 812 }],
    },
    {
      id: 'hermosillo_plaza_loop',
      vehicleKind: 'taxi',
      speedMps: 10,
      colorHex: 0xd69e2e,
      waypoints: [{ x: 3350, z: 500 }, { x: 3550, z: 500 }, { x: 3550, z: 650 }, { x: 3350, z: 650 }],
    },
  ],
  parkedVehicles: [
    { id: 'parked_horse_muelle', vehicleKind: 'horse', x: -135, z: 505, heading: 0.8, colorHex: 0x6f4e37 },
    { id: 'parked_horse_colisio', vehicleKind: 'horse', x: -245, z: -410, heading: 1.2, colorHex: 0x5c3a21 },
    { id: 'parked_station_classic', vehicleKind: 'willys_v8', x: 3010, z: 640, heading: Math.PI / 2, colorHex: 0x8b4513 },
    { id: 'parked_muelle_1', vehicleKind: 'willys_v8', x: -150, z: 515, heading: -Math.PI / 4, colorHex: 0x5c6b57 },
    { id: 'parked_muelle_2', vehicleKind: 'renault4_turbo', x: -185, z: 505, heading: -Math.PI / 4, colorHex: 0x2b6cb0 },
    { id: 'parked_plaza_1', vehicleKind: 'renault4_turbo', x: 5, z: 112, heading: Math.PI / 2, colorHex: 0xc26d38 },
    { id: 'parked_plaza_2', vehicleKind: 'taxi', x: -38, z: 145, heading: 0, colorHex: 0xd69e2e },
    { id: 'parked_billares_1', vehicleKind: 'willys_v8', x: -135, z: 325, heading: -Math.PI / 4, colorHex: 0xc62828 },
    { id: 'parked_safehouse_1', vehicleKind: 'renault4_turbo', x: -52, z: 205, heading: Math.PI / 4, colorHex: 0xf4ebd9 },
    { id: 'parked_carr100_1', vehicleKind: 'taxi', x: -410, z: -310, heading: -Math.PI / 2, colorHex: 0xd69e2e },
    { id: 'parked_carr100_2', vehicleKind: 'willys_v8', x: -180, z: -310, heading: Math.PI / 2, colorHex: 0x5c6b57 },
    { id: 'parked_luigis_1', vehicleKind: 'renault4_turbo', x: -500, z: -115, heading: -Math.PI / 4, colorHex: 0xb8522e },
    { id: 'parked_brisa_1', vehicleKind: 'willys_v8', x: -665, z: 230, heading: -Math.PI / 4, colorHex: 0x1e5f74 },
    { id: 'parked_colisio_1', vehicleKind: 'renault4_turbo', x: -245, z: -405, heading: 0, colorHex: 0x7c5836 },
    { id: 'parked_colisio_2', vehicleKind: 'taxi', x: -390, z: -410, heading: Math.PI / 2, colorHex: 0xd69e2e },
    { id: 'parked_artesanos_1', vehicleKind: 'willys_v8', x: -90, z: -80, heading: -Math.PI / 4, colorHex: 0x455a64 },
    { id: 'parked_fuentes_1', vehicleKind: 'renault4_turbo', x: 680, z: -40, heading: Math.PI / 4, colorHex: 0x2b6cb0 },
    { id: 'parked_fuentes_2', vehicleKind: 'willys_v8', x: 740, z: 110, heading: -Math.PI / 2, colorHex: 0x5c6b57 },
    { id: 'parked_lacruz_1', vehicleKind: 'taxi', x: 220, z: 650, heading: -Math.PI / 4, colorHex: 0xd69e2e },
    { id: 'parked_kinomagico_1', vehicleKind: 'renault4_turbo', x: 600, z: 1075, heading: 0, colorHex: 0xd81b60 },
    { id: 'parked_playahotel_1', vehicleKind: 'willys_v8', x: -1320, z: -415, heading: Math.PI / 4, colorHex: 0xf8f3eb },
  ],
};

export const LANDMARKS = KINO_MAP.landmarks;
export const MISSION_WAYPOINTS = KINO_MAP.missionWaypoints;
export const TRAFFIC_ROUTES = KINO_MAP.trafficRoutes;
export const PARKED_VEHICLES = KINO_MAP.parkedVehicles ?? [];
export const PAY_N_SPRAY_ZONES = KINO_MAP.payNSprayZones ?? [];
export const STUNT_JUMPS = KINO_MAP.stuntJumps ?? [];
