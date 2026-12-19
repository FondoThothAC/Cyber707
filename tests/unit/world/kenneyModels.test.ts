import { describe, expect, it } from 'vitest';
import { KENNEY_MODEL_URLS, KENNEY_SCENERY } from '../../../src/world/kenneyModels';

describe('Kenney CC0 scenery catalog', () => {
  it('points every catalog entry at a local .glb', () => {
    for (const url of Object.values(KENNEY_MODEL_URLS)) {
      expect(url.endsWith('.glb')).toBe(true);
    }
  });

  it('defines deterministic placements inside the Sonora world', () => {
    expect(KENNEY_SCENERY.length).toBeGreaterThanOrEqual(4);
    for (const spec of KENNEY_SCENERY) {
      expect(spec.placements.length).toBeGreaterThan(0);
      for (const placement of spec.placements) {
        expect(Number.isFinite(placement.x)).toBe(true);
        expect(Number.isFinite(placement.z)).toBe(true);
        expect(Math.abs(placement.x)).toBeLessThan(4200);
        expect(Math.abs(placement.z)).toBeLessThan(4200);
        expect(placement.scale ?? 1).toBeGreaterThan(0);
      }
    }
  });

  it('keeps boats in the sea near the pier', () => {
    const boats = KENNEY_SCENERY.find((spec) => spec.id === 'kenney_boats_fishing');
    expect(boats).toBeDefined();
    for (const placement of boats?.placements ?? []) {
      expect(placement.x).toBeLessThan(-180);
      expect(placement.z).toBeGreaterThan(550);
      expect(placement.y).toBeLessThan(0);
    }
  });
});
