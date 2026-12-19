import * as THREE from 'three';
import {
  KINO_BAKED_PIER,
  KINO_BUILDING_SPECS,
  KINO_MAP,
  type KinoBuildingSpec,
} from '../../config/maps/kino';
import type { ParkZone } from '../../types/game';
import type { DistrictDef } from '../../types/world';
import { createNeonSignTexture } from '../pbrTextures';

export const KINO_DISTRICTS: readonly DistrictDef[] = [
  { id: 'kino_viejo', name: 'Kino Viejo', center: { x: 0, z: 120 }, radius: 900, groundColorHex: 0xd9c29c },
  { id: 'muelle', name: 'Muelle de Kino', center: { x: Math.round(KINO_BAKED_PIER.startX), z: Math.round(KINO_BAKED_PIER.startZ) }, radius: 60, groundColorHex: 0xedd9b4 },
  { id: 'corredor', name: 'Corredor Carretero', center: { x: 800, z: -320 }, radius: 300, groundColorHex: 0xc9b086 },
  { id: 'hillo_mina', name: 'Distrito Minero de Hillo', center: { x: 1200, z: -320 }, radius: 260, groundColorHex: 0xa67c52 },
];

interface SharedMaterialPalette {
  readonly walls: Map<number, THREE.MeshStandardMaterial>;
  readonly trims: Map<number, THREE.MeshStandardMaterial>;
  readonly glass: THREE.MeshStandardMaterial;
  readonly woodDoor: THREE.MeshStandardMaterial;
  readonly shutter: THREE.MeshStandardMaterial;
  readonly tinaco: THREE.MeshStandardMaterial;
  readonly goldCross: THREE.MeshStandardMaterial;
  readonly parkGrass: THREE.MeshStandardMaterial;
  readonly plazaTile: THREE.MeshStandardMaterial;
  readonly sportsTurf: THREE.MeshStandardMaterial;
  readonly waterPool: THREE.MeshStandardMaterial;
  readonly palmTrunk: THREE.MeshStandardMaterial;
  readonly palmLeaf: THREE.MeshStandardMaterial;
  readonly kioskBase: THREE.MeshStandardMaterial;
  readonly kioskRoof: THREE.MeshStandardMaterial;
  readonly islandRock: THREE.MeshStandardMaterial;
}

function createSharedPalette(): SharedMaterialPalette {
  return {
    walls: new Map<number, THREE.MeshStandardMaterial>(),
    trims: new Map<number, THREE.MeshStandardMaterial>(),
    glass: new THREE.MeshStandardMaterial({ color: 0x1c2b36, roughness: 0.25, metalness: 0.2 }),
    woodDoor: new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 }),
    shutter: new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45 }),
    tinaco: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.6 }),
    goldCross: new THREE.MeshStandardMaterial({ color: 0xc9972c, roughness: 0.4, metalness: 0.4 }),
    parkGrass: new THREE.MeshStandardMaterial({
      color: 0x4d8b46,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    plazaTile: new THREE.MeshStandardMaterial({
      color: 0xcfb997,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    sportsTurf: new THREE.MeshStandardMaterial({
      color: 0x5b9a49,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    waterPool: new THREE.MeshStandardMaterial({
      color: 0x19a7ce,
      roughness: 0.3,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.9 }),
    palmLeaf: new THREE.MeshStandardMaterial({ color: 0x4e8f45, roughness: 0.9, emissive: 0x17301a, emissiveIntensity: 0.45 }),
    kioskBase: new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.8 }),
    kioskRoof: new THREE.MeshStandardMaterial({ color: 0xb8522e, roughness: 0.7 }),
    islandRock: new THREE.MeshStandardMaterial({ color: 0x9b805c, roughness: 0.95 }),
  };
}

function getWallMat(palette: SharedMaterialPalette, colorHex: number): THREE.MeshStandardMaterial {
  let mat = palette.walls.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.86 });
    palette.walls.set(colorHex, mat);
  }
  return mat;
}

function getTrimMat(palette: SharedMaterialPalette, trimHex: number): THREE.MeshStandardMaterial {
  let mat = palette.trims.get(trimHex);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.75 });
    palette.trims.set(trimHex, mat);
  }
  return mat;
}

function buildKinoBuilding(
  b: KinoBuildingSpec & { readonly lotW?: number; readonly lotD?: number },
  palette: SharedMaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);
  group.rotation.y = b.yaw;

  const wallRole = b.style === 'block' ? 'concrete' : b.style === 'terracotta' ? 'terracotta' : 'stucco';
  const wallMat = getWallMat(palette, b.colorHex);
  const trimMat = getTrimMat(palette, b.trimHex);

  // Ground levels: street (0.014) < sidewalk (0.02) < patio (0.06) < house floor (0.12).
  const PATIO_Y = 0.06;
  const FLOOR_Y = 0.12;
  const lotW = b.lotW ?? b.w + 1.8;
  const lotD = b.lotD ?? b.d + 1.8;
  // The lot runs inland from the sidewalk, with a small front yard before the house.
  const lotZ = b.d / 2 + 1.5 - lotD / 2;
  const lot = new THREE.Mesh(new THREE.BoxGeometry(lotW, 0.12, lotD), palette.plazaTile);
  lot.position.set(0, PATIO_Y, lotZ);
  lot.receiveShadow = true;
  group.add(lot);

  // Walled property: perimeter walls with a gate gap at the front.
  if (b.lotW !== undefined) {
    const wallH = 0.9;
    // Real Sonoran walls are muted adobe plaster, not the vivid facade trim.
    const lotWallTones = [0xbfae95, 0xa89274, 0xcbb9a0, 0x9c8a72] as const;
    const lotWallMat = getWallMat(
      palette,
      lotWallTones[Math.floor(hashString(b.id) * lotWallTones.length) % lotWallTones.length]!,
    );
    const frontZ = lotZ + lotD / 2;
    const backZ = lotZ - lotD / 2;
    const gateHalf = 2.0;
    const sideWall = new THREE.BoxGeometry(0.18, wallH, lotD);
    for (const side of [-1, 1] as const) {
      const wall = new THREE.Mesh(sideWall, lotWallMat);
      wall.position.set(side * lotW / 2, PATIO_Y + wallH / 2, lotZ);
      group.add(wall);
    }
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(lotW, wallH, 0.18), lotWallMat);
    backWall.position.set(0, PATIO_Y + wallH / 2, backZ);
    group.add(backWall);
    const frontWing = (lotW / 2 - gateHalf) / 2;
    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(frontWing, wallH, 0.18), lotWallMat);
      wing.position.set(side * (gateHalf + frontWing / 2), PATIO_Y + wallH / 2, frontZ);
      group.add(wing);
      // Trim-colored gate posts keep the lot entrance readable.
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH + 0.35, 0.3), trimMat);
      post.position.set(side * gateHalf, PATIO_Y + (wallH + 0.35) / 2, frontZ);
      group.add(post);
    }
    // A shade tree in the back patio.
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.4, 5), palette.palmTrunk);
    trunk.position.set(lotW * 0.24, PATIO_Y + 1.2, backZ + 5);
    group.add(trunk);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.1, 11, 8), palette.palmLeaf);
    canopy.position.set(lotW * 0.24, PATIO_Y + 3.4, backZ + 5);
    group.add(canopy);
  }

  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
  body.position.y = FLOOR_Y + b.h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData.surfaceRole = wallRole;
  group.add(body);

  // Colored roof parapet
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.35, 0.4, b.d + 0.35), trimMat);
  parapet.position.y = FLOOR_Y + b.h + 0.2;
  parapet.userData.surfaceRole = 'plaster';
  group.add(parapet);

  // Roof water tank (tinaco) on houses and shops
  if (b.style !== 'church') {
    const tinaco = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 6), palette.tinaco);
    tinaco.position.set(b.w * 0.22, FLOOR_Y + b.h + 0.9, -b.d * 0.2);
    group.add(tinaco);
  }

  // Front facade: door + windows (and awning for commercial shops)
  const frontZ = b.d / 2 + 0.06;
  const isCommercial = b.category === 'commercial';
  const doorWidth = isCommercial ? Math.min(3.4, b.w * 0.38) : 1.4;
  const doorHeight = isCommercial ? 2.6 : 2.1;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(doorWidth, doorHeight, 0.12),
    isCommercial ? palette.shutter : palette.woodDoor,
  );
  door.position.set(0, FLOOR_Y + doorHeight / 2, frontZ);
  group.add(door);

  if (b.w >= 7) {
    const winW = isCommercial ? Math.min(2.2, b.w * 0.22) : 1.4;
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(winW, 1.25, 0.12), palette.glass);
      win.position.set(side * b.w * 0.3, FLOOR_Y + 2.2, frontZ);
      group.add(win);
    }
  }

  // Front yard: low fence with a gate gap, plus a patio wash basin on some lots.
  const seed = hashString(b.id);
  if (b.style !== 'church' && b.lotW === undefined) {
    const fenceW = (b.w + 1.6) * 0.5 - 0.9;
    for (const side of [-1, 1] as const) {
      const fence = new THREE.Mesh(new THREE.BoxGeometry(fenceW, 0.55, 0.12), trimMat);
      fence.position.set(side * (fenceW / 2 + 0.75), PATIO_Y + 0.275, frontZ + 1.1);
      group.add(fence);
    }
    if (seed > 0.5) {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.5, 6), palette.plazaTile);
      basin.position.set(b.w * 0.32, PATIO_Y + 0.25, frontZ + 1.4);
      group.add(basin);
    }
  }

  // Porch for flat-roof houses.
  if (b.style === 'block' && b.category === 'house') {
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.72, 0.14, 1.8), palette.kioskRoof);
    porchRoof.position.set(0, FLOOR_Y + 2.6, frontZ + 0.9);
    group.add(porchRoof);
    for (const side of [-1, 1] as const) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), palette.woodDoor);
      post.position.set(side * b.w * 0.3, FLOOR_Y + 1.2, frontZ + 1.7);
      group.add(post);
    }
  }

  // A second floor on some stucco houses.
  if (b.style === 'stucco' && b.category === 'house' && seed > 0.6) {
    const upperW = b.w * 0.62;
    const upperH = b.h * 0.55;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, b.d * 0.62), wallMat);
    upper.position.set(0, FLOOR_Y + b.h + upperH / 2, -b.d * 0.15);
    upper.castShadow = true;
    group.add(upper);
    const upperRoof = new THREE.Mesh(
      new THREE.BoxGeometry(upperW + 0.5, 0.3, b.d * 0.62 + 0.5),
      trimMat,
    );
    upperRoof.position.set(0, FLOOR_Y + b.h + upperH + 0.15, -b.d * 0.15);
    group.add(upperRoof);
  }

  // Commercial awning (marquesina)
  if (isCommercial) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.9, 0.22, 1.5), trimMat);
    awning.position.set(0, FLOOR_Y + Math.min(b.h - 0.8, 3.2), b.d / 2 + 0.75);
    group.add(awning);
  }

  // Real shop / landmark signboard
  if (b.label) {
    const signTex = createNeonSignTexture(b.label, b.trimHex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const signW = Math.min(Math.max(b.w * 0.8, 4.2), 9.0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, 1.35), signMat);
    sign.position.set(0, FLOOR_Y + b.h - 0.55, b.d / 2 + 0.15);
    group.add(sign);
  }

  // Church bell tower & gold cross
  if (b.style === 'church') {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.2, 3.6), wallMat);
    tower.position.set(0, FLOOR_Y + b.h + 2.6, -b.d * 0.18);
    tower.userData.surfaceRole = 'stucco';
    group.add(tower);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.0, 0.32), palette.goldCross);
    vBar.position.set(0, FLOOR_Y + b.h + 6.1, -b.d * 0.18);
    group.add(vBar);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.32, 0.32), palette.goldCross);
    hBar.position.set(0, FLOOR_Y + b.h + 6.4, -b.d * 0.18);
    group.add(hBar);
  }

  return group;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function addPalmTree(parent: THREE.Group, x: number, z: number, palette: SharedMaterialPalette): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6.0, 6), palette.palmTrunk);
  trunk.position.set(x, 3.0, z);
  trunk.userData.surfaceRole = 'palm_bark';
  parent.add(trunk);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.8, 6), palette.palmLeaf);
  crown.position.set(x, 6.2, z);
  crown.userData.surfaceRole = 'palm_leaves';
  parent.add(crown);
}

function buildPark(park: ParkZone, palette: SharedMaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.name = park.id;

  if (park.polygon.length >= 3) {
    const shape = new THREE.Shape();
    park.polygon.forEach((pt, idx) => {
      if (idx === 0) shape.moveTo(pt.x, -pt.z);
      else shape.lineTo(pt.x, -pt.z);
    });
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mat =
      park.kind === 'water_park'
        ? palette.waterPool
        : park.kind === 'sports'
          ? palette.sportsTurf
          : /plaza/i.test(park.name)
            ? palette.plazaTile
            : palette.parkGrass;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.02;
    mesh.receiveShadow = true;
    mesh.userData.surfaceRole = park.kind === 'park' ? 'concrete' : 'terrain';
    group.add(mesh);
  }

  // Plaza Municipal gets the central octagonal kiosk + perimeter palms
  if (/plaza municipal/i.test(park.name)) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.2, 8), palette.kioskBase);
    base.position.set(park.x, 0.6, park.z);
    base.userData.surfaceRole = 'stucco';
    group.add(base);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.2, 8), palette.kioskRoof);
    roof.position.set(park.x, 3.8, park.z);
    roof.userData.surfaceRole = 'terracotta';
    group.add(roof);

    for (const [ox, oz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]] as const) {
      addPalmTree(group, park.x + ox, park.z + oz, palette);
    }
  } else if (park.kind === 'park' || park.kind === 'water_park') {
    addPalmTree(group, park.x - park.w * 0.3, park.z - park.d * 0.3, palette);
    addPalmTree(group, park.x + park.w * 0.3, park.z + park.d * 0.3, palette);
  }

  return group;
}

function buildKinoWaterfrontAndProps(palette: SharedMaterialPalette): THREE.Group {
  const extras = new THREE.Group();

  // Twin mission-style domed gateway towers framing Muelle Bahía de Kino
  const towerMat = getWallMat(palette, 0xf8f3eb);
  const brickMat = getTrimMat(palette, 0xa84a2a);
  const domeMat = getTrimMat(palette, 0x1e5f74);
  const px = KINO_BAKED_PIER.startX;
  const pz = KINO_BAKED_PIER.startZ;
  for (const [ox, oz] of [[-4, -4], [4, 4]] as const) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 2.0), brickMat);
    base.position.set(px + ox, 0.65, pz + oz);
    extras.add(base);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 1.6), towerMat);
    shaft.position.set(px + ox, 2.8, pz + oz);
    shaft.userData.surfaceRole = 'stucco';
    extras.add(shaft);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), domeMat);
    dome.position.set(px + ox, 4.6, pz + oz);
    extras.add(dome);
  }

  // Isla Alcatraz twin-peak silhouette offshore in the Mar de Cortés
  const islandMain = new THREE.Mesh(new THREE.ConeGeometry(80, 32, 9), palette.islandRock);
  islandMain.position.set(-1200, 10, 860);
  islandMain.userData.surfaceRole = 'terrain';
  extras.add(islandMain);
  const islandPeak2 = new THREE.Mesh(new THREE.ConeGeometry(55, 22, 8), palette.islandRock);
  islandPeak2.position.set(-1150, 6, 895);
  islandPeak2.userData.surfaceRole = 'terrain';
  extras.add(islandPeak2);

  extras.add(buildPeriodProps());

  return extras;
}

/**
 * 1958 waterfront and desert props: panga boats and fish crates at the pier,
 * cardón cacti on the desert edge and lamp posts around the plaza.
 */
function buildPeriodProps(): THREE.Group {
  const props = new THREE.Group();
  props.name = 'kino_period_props';

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d7, roughness: 0.8 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x8b6343, roughness: 0.9 });
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x4d7c4a, roughness: 0.9 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x2b2f3a,
    roughness: 0.6,
    metalness: 0.4,
  });
  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd98a,
    emissive: 0xffb800,
    emissiveIntensity: 0.6,
    roughness: 0.4,
  });

  const px = KINO_BAKED_PIER.startX;
  const pz = KINO_BAKED_PIER.startZ;

  const pangas = new THREE.Group();
  pangas.name = 'pangas';
  for (let i = 0; i < 3; i += 1) {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 5.2), hullMat);
    hull.position.set(px - 14 - i * 5, 0.35, pz + 6 + i * 3);
    hull.rotation.y = 0.3 + i * 0.25;
    hull.userData.surfaceRole = 'wood';
    pangas.add(hull);
  }
  props.add(pangas);

  const crates = new THREE.Group();
  crates.name = 'crates';
  for (let i = 0; i < 6; i += 1) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    crate.position.set(px + 6 + (i % 3) * 1.2, 0.45, pz - 3 - Math.floor(i / 3) * 1.2);
    crate.rotation.y = i * 0.4;
    crate.userData.surfaceRole = 'wood';
    crates.add(crate);
  }
  props.add(crates);

  const cardones = new THREE.Group();
  cardones.name = 'cardones';
  for (let i = 0; i < 10; i += 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.2, 6), cactusMat);
    const x = 420 + (i % 5) * 26;
    const z = -180 + Math.floor(i / 5) * 34;
    trunk.position.set(x, 1.6, z);
    trunk.userData.surfaceRole = 'terrain';
    cardones.add(trunk);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.2, 6), cactusMat);
    arm.position.set(x + 0.5, 2.3, z);
    arm.rotation.z = -0.8;
    cardones.add(arm);
  }
  props.add(cardones);

  const lamps = new THREE.Group();
  lamps.name = 'lamps';
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const x = -11 + Math.cos(angle) * 26;
    const z = 130 + Math.sin(angle) * 26;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.2, 5), lampMat);
    post.position.set(x, 2.1, z);
    lamps.add(post);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), lampGlassMat);
    glass.position.set(x, 4.3, z);
    lamps.add(glass);
  }
  props.add(lamps);

  return props;
}

export function buildKinoDistricts(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'kino_districts';
  const palette = createSharedPalette();

  for (const district of KINO_DISTRICTS) {
    const group = new THREE.Group();
    group.name = `district_${district.id}`;

    if (district.id === 'kino_viejo') {
      for (const park of KINO_MAP.parks ?? []) {
        group.add(buildPark(park, palette));
      }
      for (const spec of KINO_BUILDING_SPECS) {
        group.add(buildKinoBuilding(spec, palette));
      }
      group.add(buildKinoWaterfrontAndProps(palette));
    }

    root.add(group);
  }

  return root;
}
