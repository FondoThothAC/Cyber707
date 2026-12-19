/**
 * GLB model cache + instancing for the Kenney CC0 scenery.
 * Loads each .glb once, keeps the promise in a cache and expands it into
 * `THREE.InstancedMesh` batches so hundreds of props cost a handful of draw calls.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface InstancePlacement {
  readonly x: number;
  readonly y?: number;
  readonly z: number;
  readonly rotationY?: number;
  readonly scale?: number;
}

export type ModelLoadFn = (url: string) => Promise<THREE.Object3D>;

const defaultLoadFn: ModelLoadFn = async (url) => {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return gltf.scene;
};

/** Loads each model URL once and reuses the same promise for every caller. */
export class ModelCache {
  private readonly cache = new Map<string, Promise<THREE.Object3D>>();
  private readonly loadFn: ModelLoadFn;

  public constructor(loadFn: ModelLoadFn = defaultLoadFn) {
    this.loadFn = loadFn;
  }

  public load(url: string): Promise<THREE.Object3D> {
    let pending = this.cache.get(url);
    if (!pending) {
      pending = this.loadFn(url);
      this.cache.set(url, pending);
    }
    return pending;
  }

  public has(url: string): boolean {
    return this.cache.has(url);
  }

  public get size(): number {
    return this.cache.size;
  }

  /** Drops cached entries so their GPU resources can be garbage-collected. */
  public clear(): void {
    this.cache.clear();
  }
}

/**
 * Expands a loaded model into one `InstancedMesh` per sub-mesh, one instance per placement.
 * Returns an empty array when the model has no meshes or there are no placements.
 */
export function buildInstancedModel(
  source: THREE.Object3D,
  placements: readonly InstancePlacement[],
): THREE.InstancedMesh[] {
  if (placements.length === 0) {
    return [];
  }

  source.updateMatrixWorld(true);
  const batches: THREE.InstancedMesh[] = [];
  const placementMatrix = new THREE.Matrix4();
  const instanceMatrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();

  source.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }
    const material = Array.isArray(node.material) ? node.material[0] : node.material;
    if (!material) {
      return;
    }
    const batch = new THREE.InstancedMesh(node.geometry, material, placements.length);
    batch.name = `instanced_${node.name || 'mesh'}`;
    batch.castShadow = node.castShadow;
    batch.receiveShadow = node.receiveShadow;

    placements.forEach((placement, index) => {
      position.set(placement.x, placement.y ?? 0, placement.z);
      quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), placement.rotationY ?? 0);
      const uniformScale = placement.scale ?? 1;
      scale.set(uniformScale, uniformScale, uniformScale);
      placementMatrix.compose(position, quaternion, scale);
      instanceMatrix.multiplyMatrices(placementMatrix, node.matrixWorld);
      batch.setMatrixAt(index, instanceMatrix);
    });
    batch.instanceMatrix.needsUpdate = true;
    batches.push(batch);
  });

  return batches;
}

/** Loads a model through the cache and returns its instanced batches. */
export async function loadInstancedModel(
  cache: ModelCache,
  url: string,
  placements: readonly InstancePlacement[],
): Promise<THREE.InstancedMesh[]> {
  const source = await cache.load(url);
  return buildInstancedModel(source, placements);
}

/** Shared cache for the world's GLB scenery so each file is fetched once. */
export const worldModelCache = new ModelCache();

export interface InstancedModelOptions {
  /** Scales every placement so the model reaches this world height (meters). */
  readonly normalizeHeight?: number;
}

/** Re-scales placements so the model's bounding-box height matches the target. */
export function normalizePlacements(
  source: THREE.Object3D,
  placements: readonly InstancePlacement[],
  targetHeight: number,
): InstancePlacement[] {
  if (!(targetHeight > 0)) {
    return [...placements];
  }
  const box = new THREE.Box3().setFromObject(source);
  const height = box.max.y - box.min.y;
  if (height <= 1e-6) {
    return [...placements];
  }
  const factor = targetHeight / height;
  return placements.map((placement) => ({
    ...placement,
    scale: (placement.scale ?? 1) * factor,
  }));
}

/**
 * Instances a model into `parent` with the shared cache.
 * Returns the number of batches added.
 */
export async function attachInstancedModel(
  parent: THREE.Object3D,
  url: string,
  placements: readonly InstancePlacement[],
  name = 'kenney_model',
  options: InstancedModelOptions = {},
): Promise<number> {
  const source = await worldModelCache.load(url);
  const resolvedPlacements =
    options.normalizeHeight !== undefined
      ? normalizePlacements(source, placements, options.normalizeHeight)
      : placements;
  const batches = buildInstancedModel(source, resolvedPlacements);
  for (const batch of batches) {
    batch.name = `${name}_${batch.name}`;
    parent.add(batch);
  }
  return batches.length;
}
