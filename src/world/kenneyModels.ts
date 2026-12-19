/**
 * Kenney CC0 model catalog and deterministic placement for KINO VICE scenery.
 * Models live in `assets/models/` (vendored, CC0) and are loaded with `instancedModelLoader`.
 */

import * as THREE from 'three';
import { attachHeadlightCones } from './vehicleMeshes';
import { attachInstancedModel, type InstancePlacement } from './instancedModelLoader';

export const KENNEY_MODEL_URLS = {
  cactusShort: new URL('../../assets/models/nature-kit_cactus_short.glb', import.meta.url).href,
  cactusTall: new URL('../../assets/models/nature-kit_cactus_tall.glb', import.meta.url).href,
  rock: new URL('../../assets/models/nature-kit_cliff_block_rock.glb', import.meta.url).href,
  sedan: new URL('../../assets/models/car-kit/Models/GLB format/sedan.glb', import.meta.url).href,
  police: new URL('../../assets/models/car-kit/Models/GLB format/police.glb', import.meta.url).href,
  boatFishing: new URL(
    '../../assets/models/watercraft-kit/Models/GLB format/boat-fishing-small.glb',
    import.meta.url,
  ).href,
  boatSpeed: new URL(
    '../../assets/models/watercraft-kit/Models/GLB format/boat-speed-a.glb',
    import.meta.url,
  ).href,
} as const;

/** Kenney's GLB cars face -Z; the game's vehicles face +Z (headlight cones at +Z). */
const KENNEY_VEHICLE_YAW = Math.PI;

/**
 * Clones a Kenney vehicle GLB, normalizes it to the game's ~4.6 m length with its
 * wheels on the ground, orients it forward and attaches functional headlight cones.
 */
export function createKenneyVehicleMesh(template: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  const clone = template.clone(true);

  clone.updateMatrixWorld(true);
  const initialBox = new THREE.Box3().setFromObject(clone);
  const size = initialBox.getSize(new THREE.Vector3());
  const length = Math.max(size.x, size.z) || 1;
  const scale = 4.6 / length;
  clone.scale.setScalar(scale);
  clone.rotation.y = KENNEY_VEHICLE_YAW;
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box.min.y;

  clone.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  group.add(clone);

  attachHeadlightCones(group, 0.7, 0.7, 2.2, 4.6, 0.95);
  return group;
}

export interface KenneyScenerySpec {
  readonly id: string;
  readonly url: string;
  readonly placements: readonly InstancePlacement[];
}

function hash01(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Cacti scattered through the Costa/dessert corridor, alternating the two models. */
function cactusPlacements(count: number, offset: number): InstancePlacement[] {
  return Array.from({ length: count }, (_, i) => {
    const seed = i + offset;
    return {
      x: 1300 + hash01(seed) * 1600,
      y: 0,
      z: 950 + hash01(seed + 1) * 260,
      rotationY: hash01(seed + 2) * Math.PI * 2,
      scale: 0.8 + hash01(seed + 3) * 0.6,
    };
  });
}

/** Rocks around the Cerro de la Campana base and the desert edges. */
function rockPlacements(count: number): InstancePlacement[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const radius = 170 + hash01(i + 7) * 110;
    return {
      x: 3900 + Math.cos(angle) * radius,
      y: 0,
      z: 1000 + Math.sin(angle) * radius,
      rotationY: angle,
      scale: 1.2 + hash01(i + 9) * 1.6,
    };
  });
}

/** Small fishing and speed boats moored around the Kino pier in the Mar de Cortés. */
function boatPlacements(): InstancePlacement[] {
  return [
    { x: -240, y: -0.55, z: 640, rotationY: 0.6, scale: 1.4 },
    { x: -262, y: -0.55, z: 612, rotationY: -0.4, scale: 1.4 },
    { x: -225, y: -0.55, z: 600, rotationY: 1.2, scale: 1.2 },
    { x: -300, y: -0.55, z: 650, rotationY: 2.1, scale: 1.2 },
  ];
}

export const KENNEY_SCENERY: readonly KenneyScenerySpec[] = [
  { id: 'kenney_cactus_short', url: KENNEY_MODEL_URLS.cactusShort, placements: cactusPlacements(14, 0) },
  { id: 'kenney_cactus_tall', url: KENNEY_MODEL_URLS.cactusTall, placements: cactusPlacements(10, 40) },
  { id: 'kenney_rocks', url: KENNEY_MODEL_URLS.rock, placements: rockPlacements(12) },
  { id: 'kenney_boats_fishing', url: KENNEY_MODEL_URLS.boatFishing, placements: boatPlacements() },
  { id: 'kenney_boats_speed', url: KENNEY_MODEL_URLS.boatSpeed, placements: boatPlacements().slice(0, 2) },
];

/** Loads every Kenney scenery spec once and adds its instanced batches to the parent. */
export async function attachKenneyScenery(parent: THREE.Object3D): Promise<number> {
  let attached = 0;
  for (const spec of KENNEY_SCENERY) {
    const batches = await attachInstancedModel(parent, spec.url, spec.placements, spec.id);
    attached += batches;
  }
  return attached;
}
