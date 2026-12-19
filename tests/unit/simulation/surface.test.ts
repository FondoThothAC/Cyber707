import { describe, expect, it } from 'vitest';
import { KINO_MAP } from '../../../src/config/maps/kino';
import { isPointOnRoad } from '../../../src/simulation/surface';

describe('isPointOnRoad', () => {
  it('detects points on a Kino road and rejects open desert', () => {
    const road = KINO_MAP.roads[0];
    expect(road).toBeDefined();
    if (!road) return;
    const midX = (road.start.x + road.end.x) / 2;
    const midZ = (road.start.z + road.end.z) / 2;
    expect(isPointOnRoad(midX, midZ, KINO_MAP)).toBe(true);
    expect(isPointOnRoad(-900, 900, KINO_MAP)).toBe(false);
  });

  it('respects the margin parameter', () => {
    const road = KINO_MAP.roads[0];
    if (!road) return;
    const midX = (road.start.x + road.end.x) / 2;
    const midZ = (road.start.z + road.end.z) / 2;
    const dx = road.end.x - road.start.x;
    const dz = road.end.z - road.start.z;
    const length = Math.hypot(dx, dz) || 1;
    const offsetX = (-dz / length) * (road.width * 0.5 + 2);
    const offsetZ = (dx / length) * (road.width * 0.5 + 2);
    expect(isPointOnRoad(midX + offsetX, midZ + offsetZ, KINO_MAP)).toBe(false);
    expect(isPointOnRoad(midX + offsetX, midZ + offsetZ, KINO_MAP, 3)).toBe(true);
  });
});
