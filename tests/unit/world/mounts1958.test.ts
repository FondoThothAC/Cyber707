import { describe, expect, it } from 'vitest';
import type { MountKind } from '../../../src/types/sandbox';
import { buildMountMesh } from '../../../src/world/mounts1958';

describe('mounts1958 (3D procedural mounts)', () => {
  it('builds valid THREE.Group meshes for bicycle, motorcycle, cart, and horse', () => {
    const kinds: readonly MountKind[] = ['bicycle', 'motorcycle', 'cart', 'horse'];
    for (const kind of kinds) {
      const mesh = buildMountMesh(kind);
      expect(mesh.name).toBe(`mount_${kind}`);
      expect(mesh.children.length).toBeGreaterThanOrEqual(3);
    }
  });
});
