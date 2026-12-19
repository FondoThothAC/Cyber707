import * as THREE from 'three';
import { KINO_BAKED_PIER, KINO_LAND_POLYGON } from '../config/maps/kino';
import type { TimeOfDay, TrafficLightPhase, WorldMapConfig } from '../types/game';
import type { LoadedWorldTextureSets, PhotoPbrMaterialMaps } from './assetLoader';
import { buildKinoDistricts } from './districts/kinoDistricts';
import { buildCostaZone, buildHermosilloZone } from './districts/hermosilloZone';
import { buildKinoCityProps } from './districts/kinoCityProps';
import { buildKinoBusinessMarkers } from './districts/kinoBusinessMarkers';
import { createAsphaltTextures, createDesertDirtTextures } from './pbrTextures';
import {
  buildKinoTraditionalTransports,
  buildRailLineAndTrain,
  type BuiltKinoTrain,
} from './kinoTransports3D';

export interface BuiltKinoWorld {
  readonly group: THREE.Group;
  readonly waterMesh: THREE.Mesh;
  readonly roadblockGroup: THREE.Group;
  readonly train?: BuiltKinoTrain;
}


export const BULEVAR_BENCH_SPECS: readonly { readonly x: number; readonly z: number; readonly yaw: number }[] = [];
export const CHOLADO_STAND_SPECS: readonly { readonly id: string; readonly x: number; readonly z: number; readonly yaw: number }[] = [];
export const ROADBLOCK_OFFICER_OFFSETS: readonly { readonly x: number; readonly z: number }[] = [];

export function buildKinoWorld(map: WorldMapConfig): BuiltKinoWorld {
  const group = new THREE.Group();
  group.name = 'kino_world';

  // 1. Mar de Cortés ocean plane, animated with cheap gerstner-ish waves
  const waterGeo = new THREE.PlaneGeometry(9000, 9000, 96, 96);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0c6e91,
    emissive: 0x053447,
    emissiveIntensity: 0.4,
    roughness: 0.45,
    metalness: 0.05,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        objectNormal.x += cos(position.x * 0.12 + uTime * 1.4) * 0.0216;
        objectNormal.z += cos(position.y * 0.15 + uTime * 1.1) * 0.021;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.z += sin(position.x * 0.12 + uTime * 1.4) * 0.18
                       + cos(position.y * 0.15 + uTime * 1.1) * 0.14
                       + sin((position.x + position.y) * 0.31 + uTime * 2.3) * 0.06;`,
      );
    waterMat.userData.shader = shader;
  };
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.65, 0);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // 2. Exact 1:1 Bahía de Kino land polygon from OSM coastline
  const landShape = new THREE.Shape();
  KINO_LAND_POLYGON.forEach((pt, idx) => {
    if (idx === 0) {
      landShape.moveTo(pt.x, -pt.z);
    } else {
      landShape.lineTo(pt.x, -pt.z);
    }
  });
  landShape.closePath();

  const groundGeo = new THREE.ShapeGeometry(landShape);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xc98b6b, roughness: 0.92 });
  const dirtTextures = createDesertDirtTextures();
  dirtTextures.map.repeat.set(0.02, 0.02);
  dirtTextures.bumpMap.repeat.set(0.02, 0.02);
  dirtTextures.roughnessMap.repeat.set(0.02, 0.02);
  groundMat.map = dirtTextures.map;
  groundMat.bumpMap = dirtTextures.bumpMap;
  groundMat.roughnessMap = dirtTextures.roughnessMap;
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = 0;
  ground.receiveShadow = true;
  ground.userData.surfaceRole = 'terrain';
  group.add(ground);

  // 3. Muelle Bahía de Kino pier at exact 1:1 OSM coordinates
  const pdx = KINO_BAKED_PIER.endX - KINO_BAKED_PIER.startX;
  const pdz = KINO_BAKED_PIER.endZ - KINO_BAKED_PIER.startZ;
  const pierLen = Math.hypot(pdx, pdz);
  const pierAngle = Math.atan2(pdx, pdz);
  const pierCx = (KINO_BAKED_PIER.startX + KINO_BAKED_PIER.endX) / 2;
  const pierCz = (KINO_BAKED_PIER.startZ + KINO_BAKED_PIER.endZ) / 2;

  const pierGeo = new THREE.BoxGeometry(KINO_BAKED_PIER.width, 0.7, pierLen);
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x8b6343, roughness: 0.85 });
  const pier = new THREE.Mesh(pierGeo, pierMat);
  pier.position.set(pierCx, 0.55, pierCz);
  pier.rotation.y = pierAngle;
  pier.castShadow = true;
  pier.receiveShadow = true;
  pier.userData.surfaceRole = 'concrete';
  group.add(pier);

  // 4. 1:1 Road network (asphalt for paved highways/avenues, packed sand for residential streets)
  //    polygonOffset + distinct Y layers prevent depth-buffer Z-fighting across the 3 km map.
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x55585c,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  const asphaltTextures = createAsphaltTextures();
  asphaltTextures.map.repeat.set(2, 2);
  asphaltTextures.bumpMap.repeat.set(2, 2);
  asphaltTextures.roughnessMap.repeat.set(2, 2);
  asphaltMat.map = asphaltTextures.map;
  asphaltMat.bumpMap = asphaltTextures.bumpMap;
  asphaltMat.roughnessMap = asphaltTextures.roughnessMap;
  const dirtRoadMat = new THREE.MeshStandardMaterial({
    color: 0xd4bd96,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  dirtRoadMat.map = dirtTextures.map;
  dirtRoadMat.bumpMap = dirtTextures.bumpMap;
  dirtRoadMat.roughnessMap = dirtTextures.roughnessMap;
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.92 });
  for (const road of map.roads) {
    const dx = road.end.x - road.start.x;
    const dz = road.end.z - road.start.z;
    const length = Math.hypot(dx, dz);
    if (length < 1) continue;
    const nx = -dz / length;
    const nz = dx / length;
    const isMainPaved =
      ('paved' in road && (road as { readonly paved?: boolean }).paved === true) ||
      road.width >= 11;
    const roadGeo = new THREE.PlaneGeometry(length, road.width);
    const roadMesh = new THREE.Mesh(roadGeo, isMainPaved ? asphaltMat : dirtRoadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.rotation.z = -Math.atan2(dz, dx);
    roadMesh.position.set(
      (road.start.x + road.end.x) / 2,
      isMainPaved ? 0.014 : 0.008,
      (road.start.z + road.end.z) / 2,
    );
    roadMesh.receiveShadow = true;
    roadMesh.userData.surfaceRole = isMainPaved ? 'asphalt' : 'terrain';
    group.add(roadMesh);

    // Sidewalks (banquetas) flanking every street.
    if (length >= 6) {
      const sidewalkWidth = 1.7;
      const sidewalkGeo = new THREE.PlaneGeometry(length, sidewalkWidth);
      for (const side of [-1, 1] as const) {
        const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
        sidewalk.rotation.x = -Math.PI / 2;
        sidewalk.rotation.z = -Math.atan2(dz, dx);
        sidewalk.position.set(
          (road.start.x + road.end.x) / 2 + nx * side * (road.width * 0.5 + sidewalkWidth * 0.5),
          0.02,
          (road.start.z + road.end.z) / 2 + nz * side * (road.width * 0.5 + sidewalkWidth * 0.5),
        );
        sidewalk.receiveShadow = true;
        sidewalk.userData.surfaceRole = 'concrete';
        group.add(sidewalk);
      }
    }

    if (isMainPaved) {
      const capGeo = new THREE.CircleGeometry(road.width * 0.5, 10);
      for (const endPt of [road.start, road.end]) {
        const cap = new THREE.Mesh(capGeo, asphaltMat);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(endPt.x, 0.014, endPt.z);
        cap.receiveShadow = true;
        cap.userData.surfaceRole = 'asphalt';
        group.add(cap);
      }
    }
  }

  // 5. All 1:1 houses, commercial shops, civic buildings, and parks
  group.add(buildKinoDistricts());

  // 5b. Modular street furniture and business signs (Kenney city-kit inspired, procedural)
  group.add(buildKinoCityProps());
  group.add(buildKinoBusinessMarkers());

  // Seamless east corridor (Costa Agrícola) and Hermosillo urban zone.
  group.add(buildCostaZone());
  group.add(buildHermosilloZone());

  // 5c. Seamless east corridor and Hermosillo urban zone
  group.add(buildCostaZone());
  group.add(buildHermosilloZone());

  // 6. Ferrocarril Kino <-> Hillo rail line + moving train + horses, donkeys, carts & pangas
  const { railGroup, train } = buildRailLineAndTrain();
  group.add(railGroup);
  group.add(buildKinoTraditionalTransports());

  const roadblockGroup = new THREE.Group();
  roadblockGroup.visible = false;
  group.add(roadblockGroup);

  return { group, waterMesh, roadblockGroup, train };
}


function resolvePbrRole(
  role: unknown,
  textures: LoadedWorldTextureSets,
): { readonly set: PhotoPbrMaterialMaps | null; readonly repeat: number } {
  switch (role) {
    case 'asphalt':
      return { set: textures.asphalt, repeat: 8 };
    case 'terrain':
      return { set: textures.terrain, repeat: 28 };
    case 'concrete':
      return { set: textures.concrete, repeat: 4 };
    case 'terracotta':
      return { set: textures.terracottaPlaster, repeat: 3 };
    case 'stucco':
      return { set: textures.stucco, repeat: 3 };
    case 'plaster':
      return { set: textures.plaster, repeat: 3 };
    case 'palm_bark':
      return { set: textures.palmBark, repeat: 2 };
    case 'palm_leaves':
      return { set: textures.palmLeaves, repeat: 2 };
    default:
      return { set: null, repeat: 1 };
  }
}

export function applyPhotographicAssets(
  worldGroup: THREE.Group,
  textures: LoadedWorldTextureSets,
): void {
  const configured = new Set<THREE.Texture>();
  const upgradedMaterials = new Set<THREE.Material>();

  worldGroup.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const { set, repeat } = resolvePbrRole(node.userData.surfaceRole, textures);
    if (!set) return;

    for (const tex of [set.map, set.normalMap, set.roughnessMap]) {
      if (!configured.has(tex)) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat, repeat);
        tex.needsUpdate = true;
        configured.add(tex);
      }
    }

    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of materials) {
      if (!(mat instanceof THREE.MeshStandardMaterial) || upgradedMaterials.has(mat)) continue;
      if (!mat.map) {
        mat.map = set.map;
      }
      mat.normalMap = set.normalMap;
      mat.roughnessMap = set.roughnessMap;
      mat.needsUpdate = true;
      upgradedMaterials.add(mat);
    }
  });
}

export function resetWorldVisualCache(): void {}

export function setRoadblockVisible(
  world: BuiltKinoWorld,
  visible: boolean,
  _timeSeconds: number,
): void {
  world.roadblockGroup.visible = visible;
}

export function setWorldNightLighting(
  _group: THREE.Group,
  _waterMesh: THREE.Mesh,
  _timeOfDay: TimeOfDay,
): void {}

export function updateTrafficLightPhase(
  _world: BuiltKinoWorld,
  _phase: TrafficLightPhase,
): void {}
