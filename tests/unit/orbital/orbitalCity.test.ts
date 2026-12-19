import { describe, expect, it } from 'vitest';
import {
  ORBITAL_BIOMES,
  ORBITAL_RADIUS_METERS,
  biomeForDirection,
  generateOrbitalCity,
} from '../../../src/orbital/orbitalCity';

describe('orbitalCity generator', () => {
  it('covers the whole sphere with a cube-sphere grid', () => {
    const city = generateOrbitalCity({ cellsPerFace: 8 });
    expect(city.cells).toHaveLength(6 * 8 * 8);
    expect(city.radiusMeters).toBe(ORBITAL_RADIUS_METERS);
    // 3x3 km sphere: cell size around sqrt(9e6 / 384) ~ 153 m for 8x8 per face.
    expect(city.cellSizeMeters).toBeGreaterThan(100);
    for (const cell of city.cells) {
      const len = Math.hypot(cell.center.x, cell.center.y, cell.center.z);
      expect(len).toBeCloseTo(1, 5);
    }
  });

  it('assigns all 8 biomes somewhere on the sphere', () => {
    const city = generateOrbitalCity({ cellsPerFace: 12 });
    const seen = new Set(city.cells.map((cell) => cell.biome));
    expect(seen.size).toBe(ORBITAL_BIOMES.length);
    for (const biome of ORBITAL_BIOMES) {
      expect(seen.has(biome.id)).toBe(true);
    }
  });

  it('is deterministic for the same seed', () => {
    const a = generateOrbitalCity({ cellsPerFace: 6, seed: 'alpha' });
    const b = generateOrbitalCity({ cellsPerFace: 6, seed: 'alpha' });
    const c = generateOrbitalCity({ cellsPerFace: 6, seed: 'beta' });
    expect(JSON.stringify(a.cells)).toBe(JSON.stringify(b.cells));
    expect(JSON.stringify(a.cells)).not.toBe(JSON.stringify(c.cells));
  });

  it('puts the frozen cap north, the undercity south and ships in the sky', () => {
    expect(biomeForDirection({ x: 0, y: 1, z: 0 })).toBe('frozen');
    expect(biomeForDirection({ x: 0, y: -1, z: 0 })).toBe('undercity');
    expect(biomeForDirection({ x: -0.5, y: 0, z: -0.9 })).toBe('neon');
    const city = generateOrbitalCity({ cellsPerFace: 4 });
    expect(city.shipLanes).toHaveLength(12);
    for (const lane of city.shipLanes) {
      expect(lane.altitude).toBeGreaterThan(0);
      expect(lane.altitude).toBeLessThan(200);
    }
  });
});
