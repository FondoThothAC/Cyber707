import { describe, expect, it } from 'vitest';
import { buildKinoCityProps } from '../../../src/world/districts/kinoCityProps';
import {
  buildKinoBusinessMarkers,
  KINO_BUSINESS_MARKERS,
} from '../../../src/world/districts/kinoBusinessMarkers';

describe('kinoCityProps (modular street furniture)', () => {
  it('builds deterministic props with a summary', () => {
    const first = buildKinoCityProps();
    const second = buildKinoCityProps();
    expect(first.name).toBe('kino_city_props');

    const summary = first.userData.summary as Record<string, number>;
    expect(summary.lamps).toBeGreaterThan(10);
    expect(summary.powerPoles).toBeGreaterThan(5);
    expect(summary.benches).toBeGreaterThan(0);
    expect(summary.trashCans).toBeGreaterThan(0);
    expect(summary.marketStalls).toBeGreaterThan(0);
    expect(summary.bicycles).toBeGreaterThan(0);
    expect(summary.bulletinBoards).toBeGreaterThan(0);
    expect(second.userData.summary).toEqual(summary);
  });

  it('places one illuminated marker per business', () => {
    const group = buildKinoBusinessMarkers();
    expect(group.children).toHaveLength(KINO_BUSINESS_MARKERS.length);
    for (const spec of KINO_BUSINESS_MARKERS) {
      expect(group.getObjectByName(`business_${spec.id}`)).toBeDefined();
    }
  });
});
