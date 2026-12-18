import { describe, expect, it } from 'vitest';
import { KINO_MAP } from '../../../src/config/maps/kino';
import { resolveCircleWorldCollision } from '../../../src/simulation/physics';
import type { WorldMapConfig } from '../../../src/types/game';

describe('OBB & spatial-hash collision resolution', () => {
  it('resolves 45-degree rotated building OBB accurately without corner snags', () => {
    const yaw = Math.PI / 4;
    const halfW = 10;
    const halfD = 4;
    const ext = halfW * Math.cos(yaw) + halfD * Math.sin(yaw);

    const testMap: WorldMapConfig = {
      ...KINO_MAP,
      hasRiver: false,
      landmarks: [],
      propColliders: [],
      buildingColliders: [
        {
          id: 'rotated_house',
          minX: -ext,
          maxX: ext,
          minZ: -ext,
          maxZ: ext,
          height: 4,
          kind: 'building',
          colorHex: 0xebd9be,
          yaw,
          halfW,
          halfD,
        },
      ],
    };

    // Inside the AABB corner (8, 8) but OUTSIDE the 45-degree rotated thin box -> should NOT collide
    const cornerMiss = resolveCircleWorldCollision(8, 8, 1.0, testMap);
    expect(cornerMiss.collided).toBe(false);

    // Directly at center (0, 0) -> MUST collide
    const centerHit = resolveCircleWorldCollision(0, 0, 1.0, testMap);
    expect(centerHit.collided).toBe(true);
    expect(centerHit.hitColliderId).toBe('rotated_house');
  });
});
