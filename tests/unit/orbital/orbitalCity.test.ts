import { describe, expect, it } from 'vitest';
import {
  ORBITAL_BIOMES,
  ORBITAL_RADIUS_METERS,
  ORBITAL_SUBLEVEL_DEPTH,
  biomeForDirection,
  generateOrbitalCity,
  generateOrbitalShafts,
  resolveSublevelGround,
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

describe('sublevels', () => {
  const shafts = generateOrbitalShafts(4);
  const shaftDir = shafts[0]!;
  const awayDir = { x: 0.31, y: 0.52, z: 0.79 };

  it('spreads the shafts over the sphere', () => {
    expect(shafts).toHaveLength(4);
    for (const shaft of shafts) {
      expect(Math.hypot(shaft.x, shaft.y, shaft.z)).toBeCloseTo(1, 6);
    }
  });

  it('drops into the undercity through a shaft and stays there outside it', () => {
    const onShaft = resolveSublevelGround(shaftDir, { elevation: 0, verticalVelocity: 0, layer: 'surface' }, shafts, 0);
    expect(onShaft.layer).toBe('undercity');
    expect(onShaft.ground).toBe(-ORBITAL_SUBLEVEL_DEPTH);
    const under = resolveSublevelGround(awayDir, { elevation: -60, verticalVelocity: 0, layer: 'undercity' }, shafts, 0);
    expect(under.layer).toBe('undercity');
    expect(under.ground).toBe(-ORBITAL_SUBLEVEL_DEPTH);
  });

  it('keeps the surface ground away from the shafts', () => {
    const surface = resolveSublevelGround(awayDir, { elevation: 0, verticalVelocity: 0, layer: 'surface' }, shafts, 4);
    expect(surface.layer).toBe('surface');
    expect(surface.ground).toBe(4);
  });

  it('returns to the surface when rising inside a shaft', () => {
    const rising = resolveSublevelGround(shaftDir, { elevation: -10, verticalVelocity: 5, layer: 'undercity' }, shafts, 0);
    expect(rising.layer).toBe('surface');
    expect(rising.ground).toBe(0);
  });

  it('keeps falling into the undercity while descending near the surface', () => {
    const falling = resolveSublevelGround(
      shaftDir,
      { elevation: 0, verticalVelocity: -9.8, layer: 'undercity' },
      shafts,
      0,
    );
    expect(falling.layer).toBe('undercity');
    expect(falling.ground).toBe(-ORBITAL_SUBLEVEL_DEPTH);
  });
});
