import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  buildInstancedModel,
  loadInstancedModel,
  ModelCache,
  normalizePlacements,
} from '../../../src/world/instancedModelLoader';

function fakeModel(): THREE.Group {
  const root = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xaa3322 }),
  );
  body.name = 'body';
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.5, 1),
    new THREE.MeshStandardMaterial({ color: 0x2233aa }),
  );
  roof.name = 'roof';
  roof.position.y = 1;
  root.add(body, roof);
  return root;
}

describe('ModelCache', () => {
  it('loads each URL once and reuses the promise', async () => {
    const loadFn = vi.fn(async () => fakeModel());
    const cache = new ModelCache(loadFn);

    const [a, b] = await Promise.all([cache.load('/assets/models/house.glb'), cache.load('/assets/models/house.glb')]);
    expect(a).toBe(b);
    expect(loadFn).toHaveBeenCalledTimes(1);
    expect(cache.has('/assets/models/house.glb')).toBe(true);
    expect(cache.size).toBe(1);

    cache.clear();
    expect(cache.size).toBe(0);
  });
});

describe('buildInstancedModel', () => {
  it('creates one InstancedMesh per sub-mesh with one instance per placement', () => {
    const batches = buildInstancedModel(fakeModel(), [
      { x: 0, z: 0 },
      { x: 10, y: 2, z: -5, rotationY: Math.PI / 2, scale: 2 },
      { x: -3, z: 4 },
    ]);

    expect(batches).toHaveLength(2);
    for (const batch of batches) {
      expect(batch).toBeInstanceOf(THREE.InstancedMesh);
      expect(batch.count).toBe(3);
    }

    const matrix = new THREE.Matrix4();
    batches[0]?.getMatrixAt(1, matrix);
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    matrix.decompose(position, quaternion, scale);
    expect(position.x).toBeCloseTo(10);
    expect(position.y).toBeCloseTo(2);
    expect(position.z).toBeCloseTo(-5);
    expect(scale.x).toBeCloseTo(2);
    expect(quaternion.y).toBeCloseTo(Math.SQRT1_2);
  });

  it('returns no batches for empty placements', () => {
    expect(buildInstancedModel(fakeModel(), [])).toEqual([]);
  });

  it('loads through the cache and instances in one call', async () => {
    const cache = new ModelCache(async () => fakeModel());
    const batches = await loadInstancedModel(cache, '/assets/models/cactus.glb', [
      { x: 1, z: 2 },
      { x: 3, z: 4 },
    ]);
    expect(batches.length).toBeGreaterThan(0);
    expect(batches[0]?.count).toBe(2);
  });

  it('normalizes placements to a target world height', () => {
    const source = fakeModel();
    const sourceBox = new THREE.Box3().setFromObject(source);
    const height = sourceBox.max.y - sourceBox.min.y;
    expect(height).toBeGreaterThan(0);

    const normalized = normalizePlacements(source, [{ x: 0, z: 0, scale: 2 }], 4);
    expect(normalized[0]?.scale).toBeCloseTo((4 / height) * 2, 5);
    expect(normalizePlacements(source, [{ x: 1, z: 1 }], 0)).toEqual([{ x: 1, z: 1 }]);
  });
});
