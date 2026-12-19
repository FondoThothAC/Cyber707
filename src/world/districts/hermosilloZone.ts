/**
 * East and central zones of the seamless world: Hermosillo (urban grid, Plaza Zaragoza,
 * Estación Central, Cerro de la Campana) and the Costa Agrícola (Carretera 100,
 * cotton fields, Calle 12 station). Pure Three.js, shared materials, deterministic layout.
 */

import * as THREE from 'three';
import {
  CERRO_DE_LA_CAMPANA,
  COSTA_CALLE_12,
  HERMOSILLO_STATION,
  KINO_MAP,
  SIERRA_NORTE_PEAKS,
  getTerrainElevation,
} from '../../config/maps/kino';

function hash01(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

interface ZoneMaterials {
  readonly ground: THREE.MeshStandardMaterial;
  readonly asphalt: THREE.MeshStandardMaterial;
  readonly plazaTile: THREE.MeshStandardMaterial;
  readonly cotton: THREE.MeshStandardMaterial;
  readonly cottonRow: THREE.MeshStandardMaterial;
  readonly hill: THREE.MeshStandardMaterial;
  readonly hillGreen: THREE.MeshStandardMaterial;
  readonly treeGreen: THREE.MeshStandardMaterial;
  readonly treeGreenDark: THREE.MeshStandardMaterial;
  readonly station: THREE.MeshStandardMaterial;
  readonly stationRoof: THREE.MeshStandardMaterial;
  readonly wood: THREE.MeshStandardMaterial;
  readonly walls: Map<number, THREE.MeshStandardMaterial>;
  readonly roofs: Map<number, THREE.MeshStandardMaterial>;
}

function createMaterials(): ZoneMaterials {
  return {
    ground: new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.96 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.9 }),
    plazaTile: new THREE.MeshStandardMaterial({ color: 0xcfb997, roughness: 0.9 }),
    cotton: new THREE.MeshStandardMaterial({ color: 0xe8e6d8, roughness: 1 }),
    cottonRow: new THREE.MeshStandardMaterial({ color: 0x6f8f4f, roughness: 1 }),
    hill: new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.95 }),
    hillGreen: new THREE.MeshStandardMaterial({ color: 0x4d7c4a, roughness: 0.92 }),
    // Foliage reads almost black at dusk with the hill material; trees get brighter, softer greens.
    treeGreen: new THREE.MeshStandardMaterial({ color: 0x6aa456, roughness: 0.88, emissive: 0x1c3517, emissiveIntensity: 0.5 }),
    treeGreenDark: new THREE.MeshStandardMaterial({ color: 0x4a7d42, roughness: 0.92, emissive: 0x142a12, emissiveIntensity: 0.45 }),
    station: new THREE.MeshStandardMaterial({ color: 0xf0e1c6, roughness: 0.85 }),
    stationRoof: new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8b6343, roughness: 0.9 }),
    walls: new Map(),
    roofs: new Map(),
  };
}

function wallMaterial(mats: ZoneMaterials, colorHex: number): THREE.MeshStandardMaterial {
  let material = mats.walls.get(colorHex);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
    mats.walls.set(colorHex, material);
  }
  return material;
}

function roofMaterial(mats: ZoneMaterials, colorHex: number): THREE.MeshStandardMaterial {
  let material = mats.roofs.get(colorHex);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 });
    mats.roofs.set(colorHex, material);
  }
  return material;
}

const WALL_COLORS = [
  0xf5ecd9, 0xe8d5b7, 0xd9b08c, 0xc98b6b, 0xf0e1c6, 0xb8c4a8, 0xe4cdb0, 0xd4a373,
  0xf2e8d5, 0xcbb18f,
] as const;
const ROOF_COLORS = [0xa84a2a, 0x8b4513, 0x6b4f3a, 0xb8522e, 0x7c5836] as const;

type HouseVariant = 'flat' | 'pyramid' | 'porch' | 'shop' | 'two_story';
const HOUSE_VARIANTS: readonly HouseVariant[] = [
  'flat',
  'pyramid',
  'porch',
  'shop',
  'two_story',
  'flat',
  'porch',
];

/** One Sonoran house facing its street, with door, windows and variant roof. */
function addHouseVariant(
  parent: THREE.Group,
  mats: ZoneMaterials,
  x: number,
  z: number,
  yaw: number,
  seed: number,
): void {
  const variant = HOUSE_VARIANTS[Math.floor(hash01(seed * 1.7) * HOUSE_VARIANTS.length)] ?? 'flat';
  const width = 8 + hash01(seed) * 4;
  const depth = 7 + hash01(seed + 1) * 3;
  const height = variant === 'two_story' ? 6.2 : 3.0 + hash01(seed + 2) * 1.8;
  const wallColor = WALL_COLORS[Math.floor(hash01(seed + 4) * WALL_COLORS.length)] ?? 0xf5ecd9;
  const roofColor = ROOF_COLORS[Math.floor(hash01(seed + 5) * ROOF_COLORS.length)] ?? 0xa84a2a;

  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = yaw;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    wallMaterial(mats, wallColor),
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  if (variant === 'pyramid') {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.hypot(width, depth) * 0.52, 2.4, 4),
      roofMaterial(mats, roofColor),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = height + 1.2;
    house.add(roof);
  } else {
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.6, 0.3, depth + 0.6),
      roofMaterial(mats, roofColor),
    );
    roof.position.y = height + 0.15;
    house.add(roof);
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.12), mats.wood);
  door.position.set(-width * 0.2, 1.0, depth / 2 + 0.07);
  house.add(door);

  for (const side of [-1, 1] as const) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.12), mats.asphalt);
    window.position.set(side * width * 0.25, height * 0.55, depth / 2 + 0.07);
    house.add(window);
  }

  if (variant === 'porch' || variant === 'shop') {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.12, 1.6), mats.stationRoof);
    awning.position.set(0, 2.6, depth / 2 + 0.8);
    house.add(awning);
    for (const side of [-1, 1] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 5), mats.wood);
      post.position.set(side * width * 0.4, 1.25, depth / 2 + 1.5);
      house.add(post);
    }
  }
  if (variant === 'shop') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.8, 0.1), mats.station);
    sign.position.set(0, 3.2, depth / 2 + 0.12);
    house.add(sign);
  }

  parent.add(house);
}

/** Estación de tren: edificio, techo, andén y letrero. */
function addStation(
  parent: THREE.Group,
  mats: ZoneMaterials,
  x: number,
  z: number,
  name: string,
): void {
  const station = new THREE.Group();
  station.name = name;
  const body = new THREE.Mesh(new THREE.BoxGeometry(26, 6, 12), mats.station);
  body.position.set(x, 3, z);
  body.castShadow = true;
  station.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(28, 1, 14), mats.stationRoof);
  roof.position.set(x, 6.5, z);
  station.add(roof);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 8), mats.plazaTile);
  platform.position.set(x, 0.2, z - 9);
  platform.receiveShadow = true;
  station.add(platform);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 0.2), mats.wood);
  sign.position.set(x, 5.2, z + 6.2);
  station.add(sign);

  parent.add(station);
}

/** Hermosillo: urban grid blocks, Plaza Zaragoza, Central Station and Cerro de la Campana. */
export function buildHermosilloZone(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'hermosillo_zone';
  const mats = createMaterials();

  // Seamless desert ground east of the Kino OSM zone, displaced by the terrain function.
  const groundGeo = new THREE.PlaneGeometry(2720, 8400, 68, 210);
  const groundPositions = groundGeo.attributes.position;
  if (groundPositions) {
    for (let i = 0; i < groundPositions.count; i += 1) {
      const worldX = groundPositions.getX(i) + 2850;
      const worldZ = -groundPositions.getY(i);
      groundPositions.setZ(i, getTerrainElevation(worldX, worldZ));
    }
    groundPositions.needsUpdate = true;
    groundGeo.computeVertexNormals();
  }
  const ground = new THREE.Mesh(groundGeo, mats.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(2850, 0, 0);
  ground.receiveShadow = true;
  root.add(ground);

  // Ground patch for the CDMX centre zone (x ~5600..8400), same terrain function.
  const cdmxGroundGeo = new THREE.PlaneGeometry(2800, 2800, 70, 70);
  const cdmxPositions = cdmxGroundGeo.attributes.position;
  if (cdmxPositions) {
    for (let i = 0; i < cdmxPositions.count; i += 1) {
      const worldX = cdmxPositions.getX(i) + 7000;
      const worldZ = -cdmxPositions.getY(i);
      cdmxPositions.setZ(i, getTerrainElevation(worldX, worldZ));
    }
    cdmxPositions.needsUpdate = true;
    cdmxGroundGeo.computeVertexNormals();
  }
  const cdmxGround = new THREE.Mesh(cdmxGroundGeo, mats.ground);
  cdmxGround.name = 'cdmx_ground';
  cdmxGround.rotation.x = -Math.PI / 2;
  cdmxGround.position.set(7000, 0, 0);
  cdmxGround.receiveShadow = true;
  root.add(cdmxGround);

  // Sierra Norte backdrop (its height matches the walkable terrain function).
  const sierra = new THREE.Group();
  sierra.name = 'sierra_norte';
  for (const peak of SIERRA_NORTE_PEAKS) {
    const mountain = new THREE.Mesh(
      new THREE.ConeGeometry(peak.radius, peak.height, 20),
      mats.hill,
    );
    mountain.position.set(peak.x, peak.height / 2, peak.z);
    mountain.userData.surfaceRole = 'terrain';
    sierra.add(mountain);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(peak.radius * 1.04, peak.radius * 1.14, 2.4, 20),
      mats.hillGreen,
    );
    base.position.set(peak.x, 1.2, peak.z);
    sierra.add(base);
  }
  root.add(sierra);

  // Cerro de la Campana: the iconic hill, with a green lower ring.
  const hill = new THREE.Mesh(
    new THREE.ConeGeometry(CERRO_DE_LA_CAMPANA.radius, CERRO_DE_LA_CAMPANA.height, 32),
    mats.hill,
  );
  hill.position.set(CERRO_DE_LA_CAMPANA.x, CERRO_DE_LA_CAMPANA.height / 2, CERRO_DE_LA_CAMPANA.z);
  hill.userData.surfaceRole = 'terrain';
  root.add(hill);
  const hillBase = new THREE.Mesh(new THREE.CylinderGeometry(285, 300, 2, 32), mats.hillGreen);
  hillBase.position.set(CERRO_DE_LA_CAMPANA.x, 1, CERRO_DE_LA_CAMPANA.z);
  root.add(hillBase);

  // Urban blocks: real OSM street network and footprints come from the baked map
  // (KINO_BUILDING_SPECS / KINO_MAP.roads); the plaza ensemble below adds handcrafted detail.

  // Plaza Zaragoza ensemble (shifted onto the real plaza coordinate 3453, 586).
  const plaza = new THREE.Group();
  plaza.name = 'plaza_zaragoza';

  const kioskBase = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 1.4, 8), mats.plazaTile);
  kioskBase.position.set(3500, 0.7, 800);
  plaza.add(kioskBase);
  const kioskRoof = new THREE.Mesh(new THREE.ConeGeometry(5, 2.4, 8), mats.stationRoof);
  kioskRoof.position.set(3500, 3.6, 800);
  plaza.add(kioskRoof);

  const cathedral = new THREE.Group();
  cathedral.name = 'catedral_hermosillo';
  const nave = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 14), mats.station);
  nave.position.set(3500, 5, 880);
  nave.castShadow = true;
  cathedral.add(nave);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.stationRoof);
  dome.position.set(3500, 10, 880);
  cathedral.add(dome);
  for (const offset of [-9, 9] as const) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 17, 6), mats.station);
    tower.position.set(3500 + offset, 8.5, 880);
    tower.castShadow = true;
    cathedral.add(tower);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 4, 6), mats.stationRoof);
    spire.position.set(3500 + offset, 19, 880);
    cathedral.add(spire);
  }
  const portal = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 0.4), mats.wood);
  portal.position.set(3500, 3, 887.2);
  cathedral.add(portal);
  for (const offset of [-6, 0, 6] as const) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3, 0.3), mats.asphalt);
    window.position.set(3500 + offset, 6.2, 887.2);
    cathedral.add(window);
  }
  plaza.add(cathedral);

  const palacio = new THREE.Group();
  palacio.name = 'palacio_gobierno';
  const palacioBody = new THREE.Mesh(new THREE.BoxGeometry(34, 9, 14), mats.station);
  palacioBody.position.set(3500, 4.5, 720);
  palacioBody.castShadow = true;
  palacio.add(palacioBody);
  const palacioRoof = new THREE.Mesh(new THREE.BoxGeometry(35, 0.6, 15), mats.stationRoof);
  palacioRoof.position.set(3500, 9.3, 720);
  palacio.add(palacioRoof);
  for (let i = 0; i < 7; i += 1) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 6, 8), mats.plazaTile);
    column.position.set(3486 + i * 4.6, 3, 712);
    palacio.add(column);
  }
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(7, 3, 3), mats.stationRoof);
  pediment.position.set(3500, 10.6, 720);
  palacio.add(pediment);
  plaza.add(palacio);
  // Move the ensemble from its drafting origin (3500, 800) onto the real Plaza Zaragoza.
  plaza.position.set(-47, 0, -214);
  root.add(plaza);

  addStation(root, mats, HERMOSILLO_STATION.x, HERMOSILLO_STATION.z, 'estacion_central_hermosillo');
  root.add(buildStreetTrees(mats, 'hermosillo'));
  return root;
}

function addPalm(parent: THREE.Group, x: number, z: number, mats: ZoneMaterials): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6, 6), mats.wood);
  trunk.position.set(x, 3, z);
  parent.add(trunk);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 8), mats.treeGreen);
  crown.position.set(x, 6.3, z);
  parent.add(crown);
  for (const frond of [-1, 0, 1] as const) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.5, 5), mats.treeGreenDark);
    leaf.position.set(x + frond * 0.9, 6.05, z + frond * 0.4);
    leaf.rotation.z = frond * 0.9;
    parent.add(leaf);
  }
}

function addMesquite(parent: THREE.Group, x: number, z: number, seed: number, mats: ZoneMaterials): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.6, 5), mats.wood);
  trunk.position.set(x, 1.3, z);
  parent.add(trunk);
  const radius = 1.6 + hash01(seed) * 0.8;
  const canopyMat = hash01(seed + 7) > 0.5 ? mats.treeGreen : mats.treeGreenDark;
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 9), canopyMat);
  canopy.position.set(x, 3.2, z);
  canopy.scale.y = 0.85;
  parent.add(canopy);
  const lump = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.62, 10, 7), mats.treeGreen);
  lump.position.set(x + radius * 0.45, 3.55, z - radius * 0.3);
  parent.add(lump);
}

/** Palms around the plaza and mesquite trees along the avenues. */
function buildStreetTrees(mats: ZoneMaterials, zone: 'hermosillo' | 'costa'): THREE.Group {
  const trees = new THREE.Group();
  trees.name = zone === 'hermosillo' ? 'hermosillo_trees' : 'costa_trees';

  if (zone === 'hermosillo') {
    // Trees around every real Hermosillo park/plaza from the OSM extract.
    let seed = 11;
    for (const park of KINO_MAP.parks ?? []) {
      if (park.x < 2900) continue;
      const radius = Math.min(park.w, park.d) * 0.5;
      for (const side of [-1, 0, 1] as const) {
        seed += 1;
        addMesquite(trees, park.x + side * radius * 0.55, park.z + (side === 0 ? radius * 0.5 : 0), seed, mats);
      }
    }
    // Palms by the station and along the Carretera 100 entrance.
    for (let i = 0; i < 6; i += 1) {
      addPalm(trees, 2980 + i * 34, 640 - (i % 2) * 26, mats);
    }
  } else {
    for (let i = 0; i < 5; i += 1) {
      addMesquite(trees, 1420 + i * 180, 1010, i + 3, mats);
    }
    addPalm(trees, 2200, 565, mats);
  }

  return trees;
}

/** Costa Agrícola: cotton fields, barns and the Calle 12 intermediate station. */
export function buildCostaZone(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'costa_agricola_zone';
  const mats = createMaterials();

  const fields = new THREE.Group();
  fields.name = 'cotton_fields';
  for (let i = 0; i < 10; i += 1) {
    const x = 1250 + i * 165;
    const side = i % 2 === 0 ? -1 : 1;
    const z = 800 + side * (140 + (i % 3) * 60);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), mats.cotton);
    field.rotation.x = -Math.PI / 2;
    field.position.set(x, 0.02, z);
    field.receiveShadow = true;
    field.userData.surfaceRole = 'terrain';
    fields.add(field);

    for (let row = 0; row < 6; row += 1) {
      const rowMesh = new THREE.Mesh(new THREE.PlaneGeometry(140, 2.2), mats.cottonRow);
      rowMesh.rotation.x = -Math.PI / 2;
      rowMesh.position.set(x, 0.035, z - 37 + row * 15);
      fields.add(rowMesh);
    }
  }
  root.add(fields);

  // Agricultural barns along the corridor.
  const barns = new THREE.Group();
  barns.name = 'costa_barns';
  for (let i = 0; i < 4; i += 1) {
    const barn = new THREE.Mesh(new THREE.BoxGeometry(18, 7, 12), mats.station);
    barn.position.set(1450 + i * 380, 3.5, 1010);
    barn.castShadow = true;
    barns.add(barn);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(19, 0.6, 13), mats.stationRoof);
    roof.position.set(1450 + i * 380, 7.3, 1010);
    barns.add(roof);
  }
  root.add(barns);

  // Farm worker houses lining Carretera 100 so the corridor reads as inhabited.
  const workers = new THREE.Group();
  workers.name = 'costa_worker_houses';
  for (let i = 0; i < 9; i += 1) {
    const x = 1320 + i * 170;
    const side = i % 2 === 0 ? -1 : 1;
    addHouseVariant(workers, mats, x, 800 + side * 52, side < 0 ? Math.PI : 0, i + 300);
  }
  root.add(workers);

  addStation(root, mats, COSTA_CALLE_12.x, COSTA_CALLE_12.z, 'estacion_calle_12');
  root.add(buildStreetTrees(mats, 'costa'));
  return root;
}
